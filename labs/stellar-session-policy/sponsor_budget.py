"""Isolated sponsor budget journal. No wallet, signer, RPC or network access.

All inputs MUST originate from a trusted envelope/authorization validator.
Reserve the full maximum fee before signing. Never refund automatically:
failed, pending and unknown submissions may still incur network fees.
"""
from contextlib import closing, contextmanager
import re
import sqlite3
from pathlib import Path

MAX_AMOUNT = 10**12  # Lab arithmetic bound, not a production fee recommendation.


class Denied(ValueError):
    pass


def amount(value):
    if type(value) is not int or not 0 < value <= MAX_AMOUNT:
        raise Denied("invalid stroop amount")
    return value


def digest(value):
    if not isinstance(value, str) or re.fullmatch(r"[0-9a-f]{64}", value) is None:
        raise Denied("expected canonical digest")
    return value


def timestamp(value):
    if type(value) is not int or not 0 <= value <= 2**63 - 1:
        raise Denied("invalid ledger timestamp")
    return value


class BudgetJournal:
    def __init__(self, path, global_cap, *, bound_id=None, reopen=False):
        if str(path) in ("", ":memory:"):
            raise Denied("persistent journal required")
        self.path = path
        self.bound_id = digest(bound_id) if bound_id is not None else None
        global_cap = amount(global_cap)
        if reopen and self.bound_id is None:
            raise Denied("bound journal identity required")
        if self.bound_id is not None:
            path = Path(path)
            if path.is_symlink():
                raise Denied("journal symlink refused")
            if reopen:
                if not path.is_file():
                    raise Denied("bound journal missing")
            else:
                # Never overwrite or adopt an existing budget file.
                with path.open("xb"):
                    pass
            self.path = path.resolve()
        with self._transaction() as db:
            tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            if reopen:
                required = {"budget","sessions","reservations","sponsor_pending","session_owners",
                            "request_receipts","submission_bounds","cancelled_requests","sponsor_generation",
                            "ingress_limits","journal_identity"}
                if not required.issubset(tables):
                    raise Denied("bound journal schema missing; do not initialize")
                if db.execute("SELECT id FROM journal_identity").fetchall() != [(self.bound_id,)]:
                    raise Denied("bound journal identity mismatch")
                budget = db.execute("SELECT cap,spent FROM budget WHERE id=1").fetchone()
                reserved = db.execute("SELECT COALESCE(SUM(fee),0) FROM reservations").fetchone()[0]
                if budget != (global_cap,reserved) or not 0 <= reserved <= global_cap:
                    raise Denied("bound journal budget mismatch")
                if db.execute("PRAGMA foreign_key_check").fetchone() or db.execute("""
                    SELECT 1 FROM sessions s WHERE s.spent !=
                    (SELECT COALESCE(SUM(r.fee),0) FROM reservations r WHERE r.session=s.id)
                    OR s.spent<0 OR s.spent>s.cap LIMIT 1""").fetchone():
                    raise Denied("bound journal session accounting mismatch")
                return
            if "journal_identity" in tables:
                raise Denied("bound journal requires explicit reopen")
            if self.bound_id is not None:
                db.execute("CREATE TABLE journal_identity (id TEXT PRIMARY KEY)")
                db.execute("INSERT INTO journal_identity VALUES (?)", (self.bound_id,))
            db.execute("""CREATE TABLE IF NOT EXISTS budget (
                id INTEGER PRIMARY KEY CHECK(id=1), cap INTEGER NOT NULL,
                spent INTEGER NOT NULL)""")
            db.execute("""CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY, expires INTEGER NOT NULL,
                tx_cap INTEGER NOT NULL, cap INTEGER NOT NULL,
                spent INTEGER NOT NULL DEFAULT 0, revoked INTEGER NOT NULL DEFAULT 0)""")
            db.execute("""CREATE TABLE IF NOT EXISTS reservations (
                intent TEXT PRIMARY KEY, envelope TEXT NOT NULL UNIQUE,
                session TEXT NOT NULL REFERENCES sessions(id), fee INTEGER NOT NULL)""")
            db.execute("""CREATE TABLE IF NOT EXISTS sponsor_pending (
                sponsor TEXT PRIMARY KEY, envelope TEXT NOT NULL UNIQUE
                REFERENCES reservations(envelope), session TEXT NOT NULL REFERENCES sessions(id))""")
            db.execute("""CREATE TABLE IF NOT EXISTS session_owners (
                session TEXT PRIMARY KEY REFERENCES sessions(id), account TEXT NOT NULL)""")
            db.execute("""CREATE TABLE IF NOT EXISTS request_receipts (
                request_id TEXT PRIMARY KEY, envelope TEXT NOT NULL UNIQUE
                REFERENCES reservations(envelope), status TEXT NOT NULL DEFAULT 'PENDING')""")
            db.execute("""CREATE TABLE IF NOT EXISTS submission_bounds (
                envelope TEXT PRIMARY KEY REFERENCES reservations(envelope),
                simulated_ledger INTEGER NOT NULL, max_time INTEGER NOT NULL)""")
            db.execute("""CREATE TABLE IF NOT EXISTS cancelled_requests (
                account TEXT NOT NULL, request_id TEXT NOT NULL,
                PRIMARY KEY(account,request_id))""")
            db.execute("""CREATE TABLE IF NOT EXISTS sponsor_generation (
                sponsor TEXT PRIMARY KEY, generation INTEGER NOT NULL DEFAULT 0)""")
            db.execute("""CREATE TABLE IF NOT EXISTS ingress_limits (
                account TEXT NOT NULL, route TEXT NOT NULL, last_ms INTEGER NOT NULL,
                PRIMARY KEY(account,route))""")
            db.execute("INSERT OR IGNORE INTO budget VALUES (1, ?, 0)", (global_cap,))
            if db.execute("SELECT cap FROM budget WHERE id=1").fetchone() != (global_cap,):
                raise Denied("journal cap mismatch")

    @contextmanager
    def _transaction(self):
        # A write lock covers all checks and mutations across threads/processes.
        target = self.path.as_uri() + "?mode=rw" if self.bound_id is not None else self.path
        with closing(sqlite3.connect(target, uri=self.bound_id is not None, timeout=10, isolation_level=None)) as db:
            db.execute("PRAGMA foreign_keys=ON")
            db.execute("PRAGMA synchronous=FULL")
            db.execute("BEGIN IMMEDIATE")
            try:
                yield db
                db.commit()
            except BaseException:
                db.rollback()
                raise

    def grant(self, session, expires, tx_cap, session_cap):
        """Trusted caller only: after verifying owner-approved on-chain grant."""
        digest(session)
        timestamp(expires)
        amount(tx_cap)
        amount(session_cap)
        if tx_cap > session_cap:
            raise Denied("transaction cap exceeds session cap")
        with self._transaction() as db:
            if db.execute("SELECT 1 FROM sessions WHERE id=?", (session,)).fetchone():
                raise Denied("session already recorded")
            db.execute("INSERT INTO sessions(id,expires,tx_cap,cap) VALUES (?,?,?,?)",
                       (session, expires, tx_cap, session_cap))

    def revoke(self, session):
        digest(session)
        with self._transaction() as db:
            if db.execute("UPDATE sessions SET revoked=1 WHERE id=?", (session,)).rowcount != 1:
                raise Denied("unknown session")

    def reserve(self, session, intent, envelope, max_fee, ledger_time, *, sponsor=None, request_id=None, bounds=None, generation=None):
        """Return only for a NEW committed reservation; duplicates never reauthorize.

        intent binds the verified authorization (including network and nonce).
        envelope binds the exact transaction body including its maximum fee.
        ledger_time is supplied by the trusted ledger reader, not the browser.
        A caller must sign only that exact envelope after this method succeeds.
        """
        for value in (session, intent, envelope):
            digest(value)
        amount(max_fee)
        timestamp(ledger_time)
        if bounds is not None:
            if (sponsor is None or not isinstance(bounds, tuple) or len(bounds)!=2
                    or type(bounds[0]) is not int or not 0<bounds[0]<2**32
                    or type(bounds[1]) is not int or not ledger_time<bounds[1]<=2**63-1):
                raise Denied("invalid submission bounds")
        if request_id is not None:
            digest(request_id)
            if sponsor is None:
                raise Denied("request requires sponsor")
        if sponsor is not None and (not isinstance(sponsor, str) or re.fullmatch(r'G[A-Z2-7]{55}', sponsor) is None):
            raise Denied('invalid sponsor identity')
        if generation is not None and (sponsor is None or type(generation) is not int or generation<0):
            raise Denied("invalid sponsor generation")
        with self._transaction() as db:
            if generation is not None:
                row=db.execute("SELECT generation FROM sponsor_generation WHERE sponsor=?", (sponsor,)).fetchone()
                if generation != (row[0] if row else 0):
                    raise Denied("sponsor sequence generation changed")
            if sponsor is not None and db.execute('SELECT 1 FROM sponsor_pending WHERE sponsor=?', (sponsor,)).fetchone():
                raise Denied('sponsor has unresolved submission')
            row = db.execute("SELECT expires,tx_cap,cap,spent,revoked FROM sessions WHERE id=?",
                             (session,)).fetchone()
            if row is None:
                raise Denied("unknown session")
            expires, tx_cap, cap, spent, revoked = row
            if revoked or ledger_time >= expires:
                raise Denied("inactive session")
            if db.execute("SELECT 1 FROM reservations WHERE intent=? OR envelope=?",
                          (intent, envelope)).fetchone():
                raise Denied("duplicate authorization or envelope")
            global_cap, global_spent = db.execute("SELECT cap,spent FROM budget WHERE id=1").fetchone()
            if max_fee > tx_cap or max_fee > cap - spent or max_fee > global_cap - global_spent:
                raise Denied("fee budget exhausted")
            db.execute("INSERT INTO reservations VALUES (?,?,?,?)", (intent, envelope, session, max_fee))
            db.execute("UPDATE sessions SET spent=spent+? WHERE id=?", (max_fee, session))
            db.execute("UPDATE budget SET spent=spent+? WHERE id=1", (max_fee,))
            if sponsor is not None:
                db.execute("INSERT INTO sponsor_pending VALUES (?,?,?)", (sponsor, envelope, session))
            if bounds is not None:
                db.execute("INSERT INTO submission_bounds VALUES (?,?,?)", (envelope,*bounds))
            if request_id is not None:
                owner=db.execute("SELECT account FROM session_owners WHERE session=?", (session,)).fetchone()
                if not owner:
                    raise Denied("request requires enrolled account")
                if db.execute("SELECT 1 FROM cancelled_requests WHERE account=? AND request_id=?",
                              (owner[0],request_id)).fetchone():
                    raise Denied("request cancelled before reservation")
                if db.execute("SELECT 1 FROM request_receipts WHERE request_id=?", (request_id,)).fetchone():
                    raise Denied("duplicate request")
                db.execute("INSERT INTO request_receipts(request_id,envelope) VALUES (?,?)", (request_id,envelope))

    def spent(self, session):
        digest(session)
        with self._transaction() as db:
            row = db.execute("SELECT spent FROM sessions WHERE id=?", (session,)).fetchone()
            if row is None:
                raise Denied("unknown session")
            return row[0]

    def pending_submission(self, sponsor):
        with self._transaction() as db:
            return db.execute("SELECT envelope,session FROM sponsor_pending WHERE sponsor=?", (sponsor,)).fetchone()

    def finish_submission(self, sponsor, envelope, status):
        """Trusted receipt reader only. Definitive result releases the sequence gate, not fees."""
        digest(envelope)
        if status not in ("SUCCESS", "FAILED", "EXPIRED"):
            raise Denied("submission is unresolved")
        with self._transaction() as db:
            if db.execute("DELETE FROM sponsor_pending WHERE sponsor=? AND envelope=?",
                          (sponsor, envelope)).rowcount != 1:
                raise Denied("pending submission mismatch")
            db.execute("UPDATE request_receipts SET status=? WHERE envelope=?", (status,envelope))
            db.execute("""INSERT INTO sponsor_generation(sponsor,generation) VALUES (?,1)
                ON CONFLICT(sponsor) DO UPDATE SET generation=generation+1""", (sponsor,))

    def enroll_verified(self, session, account, expires, tx_cap, session_cap):
        """Operator-only enrollment after independent on-chain verification."""
        digest(session)
        timestamp(expires)
        amount(tx_cap)
        amount(session_cap)
        if tx_cap > session_cap or not isinstance(account, str) or re.fullmatch(r'C[A-Z2-7]{55}', account) is None:
            raise Denied("invalid session enrollment")
        with self._transaction() as db:
            row = db.execute("SELECT expires,tx_cap,cap FROM sessions WHERE id=?", (session,)).fetchone()
            binding = db.execute("SELECT account FROM session_owners WHERE session=?", (session,)).fetchone()
            if row is not None:
                if row != (expires, tx_cap, session_cap) or binding != (account,):
                    raise Denied("session enrollment mismatch")
                return
            db.execute("INSERT INTO sessions(id,expires,tx_cap,cap) VALUES (?,?,?,?)",
                       (session, expires, tx_cap, session_cap))
            db.execute("INSERT INTO session_owners VALUES (?,?)", (session, account))

    def owns_session(self, account, session):
        digest(session)
        with self._transaction() as db:
            return db.execute("SELECT account FROM session_owners WHERE session=?", (session,)).fetchone() == (account,)

    def request_receipt(self, account, request_id):
        digest(request_id)
        with self._transaction() as db:
            return db.execute("""SELECT rr.envelope,rr.status FROM request_receipts rr
                JOIN reservations r ON rr.envelope=r.envelope
                JOIN session_owners o ON r.session=o.session
                WHERE rr.request_id=? AND o.account=?""", (request_id,account)).fetchone()

    def submission_bounds(self, envelope):
        digest(envelope)
        with self._transaction() as db:
            return db.execute("SELECT simulated_ledger,max_time FROM submission_bounds WHERE envelope=?",
                              (envelope,)).fetchone()

    def reconcile_request(self, account, request_id, cancel_unsubmitted=False):
        """Read or atomically tombstone an account-scoped unreserved digest.

        A concurrent reservation either wins first and is returned, or is
        rejected by the tombstone. No fee refund or signed-envelope retry.
        """
        digest(request_id)
        if not isinstance(account,str) or re.fullmatch(r"C[A-Z2-7]{55}",account) is None:
            raise Denied("invalid receipt account")
        if type(cancel_unsubmitted) is not bool:
            raise Denied("invalid cancellation flag")
        with self._transaction() as db:
            row=db.execute("""SELECT rr.envelope,rr.status FROM request_receipts rr
                JOIN reservations r ON rr.envelope=r.envelope
                JOIN session_owners o ON r.session=o.session
                WHERE rr.request_id=? AND o.account=?""",(request_id,account)).fetchone()
            if row is not None:
                return row
            if cancel_unsubmitted:
                db.execute("INSERT OR IGNORE INTO cancelled_requests VALUES (?,?)",(account,request_id))
            if db.execute("SELECT 1 FROM cancelled_requests WHERE account=? AND request_id=?",
                          (account,request_id)).fetchone():
                return (None,"CANCELLED")
            return None


    def preparation_generation(self, sponsor):
        """Snapshot the durable sequence epoch before reading the sponsor account."""
        if not isinstance(sponsor,str) or re.fullmatch(r"G[A-Z2-7]{55}", sponsor) is None:
            raise Denied("invalid sponsor identity")
        with self._transaction() as db:
            if db.execute("SELECT 1 FROM sponsor_pending WHERE sponsor=?", (sponsor,)).fetchone():
                raise Denied("sponsor has unresolved submission")
            row=db.execute("SELECT generation FROM sponsor_generation WHERE sponsor=?", (sponsor,)).fetchone()
            return row[0] if row else 0

    def allow_ingress(self, account, route, now_ms):
        """Shared authenticated per-account/per-route throttle; no in-memory worker bypass."""
        if not isinstance(account,str) or re.fullmatch(r"C[A-Z2-7]{55}", account) is None or route not in ("/prepare","/submit","/receipt"):
            raise Denied("invalid ingress scope")
        timestamp(now_ms)
        with self._transaction() as db:
            row=db.execute("SELECT last_ms FROM ingress_limits WHERE account=? AND route=?", (account,route)).fetchone()
            if row is not None and now_ms-row[0]<500:
                return False
            db.execute("""INSERT INTO ingress_limits(account,route,last_ms) VALUES (?,?,?)
                ON CONFLICT(account,route) DO UPDATE SET last_ms=excluded.last_ms""", (account,route,now_ms))
            return True
