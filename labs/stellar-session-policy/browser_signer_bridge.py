"""Private subprocess bridge for the disposable JS signer proof."""
import json
import select
import subprocess
from pathlib import Path
from stellar_sdk import Keypair, xdr


class BrowserSigner:
    def __init__(self, owner, ids):
        self.owner, self.ids = owner, ids
        self.process = None

    def __enter__(self):
        self.process = subprocess.Popen(
            ["node", str(Path(__file__).with_name("browser_signer_worker.mjs"))],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        )
        try:
            result = self.call("init", owner=self.owner, **self.ids)
            self.public = Keypair.from_public_key(result["publicKey"]).raw_public_key()
            return self
        except BaseException:
            self.close()
            raise

    def close(self):
        if self.process is not None:
            if self.process.poll() is None:
                self.process.terminate()
                try:
                    self.process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    self.process.kill()
                    self.process.wait()
            self.process.stdin.close()
            self.process.stdout.close()

    def __exit__(self, *exc):
        self.close()

    def call(self, method, **fields):
        if self.process.poll() is not None:
            raise RuntimeError("JavaScript signer process unavailable")
        self.process.stdin.write((json.dumps({"method":method, **fields})+"\n").encode())
        self.process.stdin.flush()
        if not select.select([self.process.stdout], [], [], 45)[0]:
            raise RuntimeError("JavaScript signer response timeout")
        result = json.loads(self.process.stdout.readline())
        if "error" in result:
            raise RuntimeError("JavaScript signer rejected request")
        return result

    def raw_public_key(self):
        return self.public

    def activate(self):
        if self.call("activate") != {"phase":"active"}:
            raise RuntimeError("JavaScript grant activation failed")

    def sign_entry(self, entry, action):
        result = self.call("sign", authorization=entry.to_xdr(), action=action)
        return xdr.SorobanAuthorizationEntry.from_xdr(result["authorization"])
