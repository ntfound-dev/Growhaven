import hashlib
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from sponsor_budget import BudgetJournal, Denied


def h(value):
    return hashlib.sha256(str(value).encode()).hexdigest()


class BudgetTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "budget.sqlite"
        self.j = BudgetJournal(self.path, 1000)
        self.s = h("session")
        self.j.grant(self.s, 1200, 100, 250)

    def reserve(self, n, fee=100, time=100, journal=None):
        (journal or self.j).reserve(self.s, h(f"intent{n}"), h(f"env{n}"), fee, time)

    def test_transaction_and_session_caps(self):
        with self.assertRaises(Denied):
            self.reserve(0, 101)
        self.reserve(1)
        self.reserve(2)
        with self.assertRaises(Denied):
            self.reserve(3, 51)
        self.reserve(3, 50)
        self.assertEqual(self.j.spent(self.s), 250)

    def test_replay_even_with_changed_envelope(self):
        self.reserve(1)
        with self.assertRaises(Denied):
            self.reserve(1)
        with self.assertRaises(Denied):
            self.j.reserve(self.s, h("intent1"), h("changed"), 20, 100)
        with self.assertRaises(Denied):
            self.j.reserve(self.s, h("changed"), h("env1"), 20, 100)
        self.assertEqual(self.j.spent(self.s), 100)

    def test_expiry_and_revocation(self):
        with self.assertRaises(Denied):
            self.reserve(0, time=1200)
        self.reserve(1, time=1199)
        self.j.revoke(self.s)
        with self.assertRaises(Denied):
            self.reserve(2)
        with self.assertRaises(Denied):
            self.j.grant(self.s, 9999, 100, 250)

    def test_crash_or_unknown_receipt_keeps_reservation(self):
        self.reserve(1)
        restarted = BudgetJournal(self.path, 1000)
        self.assertEqual(restarted.spent(self.s), 100)
        with self.assertRaises(Denied):
            self.reserve(1, journal=restarted)
        with self.assertRaises(Denied):
            BudgetJournal(self.path, 2000)

    def test_global_cap_across_sessions(self):
        for n in range(4):
            s = h(f"other{n}")
            self.j.grant(s, 1200, 250, 250)
            self.j.reserve(s, h(f"i{n}"), h(f"e{n}"), 250, 100)
        with self.assertRaises(Denied):
            self.reserve(1, 1)

    def test_concurrent_reservations(self):
        def attempt(n):
            try:
                self.reserve(n, journal=BudgetJournal(self.path, 1000))
                return True
            except Denied:
                return False
        with ThreadPoolExecutor(max_workers=8) as pool:
            self.assertEqual(sum(pool.map(attempt, range(12))), 2)
        self.assertEqual(self.j.spent(self.s), 200)

    def test_invalid_input(self):
        for fee in (0, -1, True, 0.5, 10**13):
            with self.assertRaises(Denied):
                self.reserve(1, fee)
        with self.assertRaises(Denied):
            self.j.reserve(self.s, "bad", h("env"), 10, 100)
        with self.assertRaises(Denied):
            self.reserve(1, time=-1)
        self.assertEqual(self.j.spent(self.s), 0)

    def test_generation_rejects_stale_preparation_after_receipt(self):
        sponsor="G"+"A"*55
        other=BudgetJournal(self.path,1000)
        epoch=self.j.preparation_generation(sponsor)
        other.reserve(self.s,h("a"),h("b"),50,100,sponsor=sponsor,generation=epoch)
        with self.assertRaises(Denied):
            self.j.preparation_generation(sponsor)
        other.finish_submission(sponsor,h("b"),"SUCCESS")
        self.assertEqual(self.j.preparation_generation(sponsor),epoch+1)
        with self.assertRaises(Denied):
            self.j.reserve(self.s,h("c"),h("d"),50,101,sponsor=sponsor,generation=epoch)
        self.assertEqual(self.j.spent(self.s),50)
        self.j.reserve(self.s,h("c"),h("d"),50,101,sponsor=sponsor,generation=epoch+1)
        self.assertEqual(self.j.spent(self.s),100)

    def test_shared_ingress_throttle(self):
        account="C"+"A"*55
        other=BudgetJournal(self.path,1000)
        self.assertTrue(self.j.allow_ingress(account,"/prepare",1000))
        self.assertFalse(other.allow_ingress(account,"/prepare",1499))
        self.assertFalse(other.allow_ingress(account,"/prepare",999))
        self.assertTrue(other.allow_ingress(account,"/receipt",1000))
        self.assertTrue(other.allow_ingress(account,"/prepare",1500))
        with ThreadPoolExecutor(max_workers=4) as pool:
            results=list(pool.map(lambda _:BudgetJournal(self.path,1000).allow_ingress(account,"/submit",2000),range(8)))
        self.assertEqual(sum(results),1)


if __name__ == "__main__":
    unittest.main()
