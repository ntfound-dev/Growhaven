"""Local Testnet sponsor API, explicitly configured by an operator.

No public deployment is provided. Use a trusted same-origin TLS reverse proxy
for any browser experiment; never expose wsgiref to the Internet. Credentials
are independent of the wallet and session secret, stored only as hashes.
"""
import hashlib
import hmac
import json
import re
import time
from sponsor_budget import Denied, amount

MAX_BODY=20000
TOKEN=re.compile(r"[A-Za-z0-9_-]{43,128}")
DIGEST=re.compile(r"[0-9a-f]{64}")


def create_app(engine, registry, access, tx_cap, session_cap):
    """access maps reviewed account -> SHA256 of random, operator-issued token."""
    access=dict(access)
    amount(tx_cap)
    amount(session_cap)
    if tx_cap>session_cap or not access or any(
        account not in registry.bindings or not isinstance(d,str) or not DIGEST.fullmatch(d)
        for account,d in access.items()) or len(set(access.values()))!=len(access):
        raise Denied("invalid sponsor API config")
    last={}
    def app(env, start_response):
        def respond(code, data):
            raw=json.dumps(data,separators=(",",":")).encode()
            start_response(code,[("Content-Type","application/json"),("Cache-Control","no-store"),
                ("X-Content-Type-Options","nosniff"),("Content-Length",str(len(raw)))])
            return [raw]
        path=env.get("PATH_INFO","")
        if env.get("REQUEST_METHOD")!="POST" or env.get("QUERY_STRING") or path not in (
            "/prepare","/submit","/receipt"):
            return respond("404 Not Found",{"error":"not found"})
        auth=env.get("HTTP_AUTHORIZATION","")
        token=auth[7:] if auth.startswith("Bearer ") else ""
        if not TOKEN.fullmatch(token):
            return respond("401 Unauthorized",{"error":"unauthorized"})
        digest=hashlib.sha256(token.encode()).hexdigest()
        account=next((a for a,d in access.items() if hmac.compare_digest(digest,d)),None)
        if account is None:
            return respond("401 Unauthorized",{"error":"unauthorized"})
        # Local single-worker lab rate limit. Deployment needs shared ingress limits.
        now=time.monotonic()
        if now-last.get((account,path),-1e9)<0.5:
            return respond("429 Too Many Requests",{"error":"rate limited"})
        last[(account,path)]=now
        try:
            n=int(env.get("CONTENT_LENGTH",""))
            if not 0<n<=MAX_BODY or env.get("CONTENT_TYPE","").split(";")[0]!="application/json":
                raise ValueError()
            body=json.loads(env["wsgi.input"].read(n))
            if not isinstance(body,dict):
                raise ValueError()
            if path=="/prepare" and set(body)=={"action"} and body["action"] in ("Rest","Sleep","Drink"):
                # Only operator-allowlisted, authenticated users get fixed caps.
                registry.enroll(account,tx_cap,session_cap)
                result=engine.prepare(account,body["action"])
            elif path=="/submit" and set(body)=={"authorization"} and isinstance(body["authorization"],str):
                result=engine.submit(account,body["authorization"],tracked=True)
            elif path=="/receipt" and set(body) in ({"request_id"},{"request_id","cancel_unsubmitted"}) and isinstance(body["request_id"],str) and DIGEST.fullmatch(body["request_id"]) and type(body.get("cancel_unsubmitted",False)) is bool:
                result=engine.receipt_request(account,body["request_id"],cancel_unsubmitted=body.get("cancel_unsubmitted",False))
            else:
                raise ValueError()
            return respond("200 OK",result)
        except Denied:
            return respond("409 Conflict",{"error":"request denied; check session or receipt"})
        except (ValueError,TypeError):
            return respond("400 Bad Request",{"error":"invalid request"})
        except Exception:
            # Do not return RPC details, secret-bearing exceptions or tokens.
            return respond("503 Service Unavailable",{"error":"request outcome uncertain; check receipt"})
    return app
