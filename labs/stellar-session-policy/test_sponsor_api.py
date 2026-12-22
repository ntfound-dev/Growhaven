import unittest
import io
import json
import hashlib
from types import SimpleNamespace
from sponsor_api import create_app

class ApiTests(unittest.TestCase):
    def test_auth_scope_and_routes(self):
        token="a"*43
        calls=[]
        engine=SimpleNamespace(allow_request=lambda a,p:True,prepare=lambda a,v: calls.append((a,v)) or {"authorization":"test"},
            submit=lambda a,v,tracked: {"request_id":"b"*64},receipt_request=lambda a,v,cancel_unsubmitted=False: {"status":"CANCELLED" if cancel_unsubmitted else "UNKNOWN"})
        registry=SimpleNamespace(bindings={"account":1},enroll=lambda *a:None)
        def send(path,body,auth):
            app=create_app(engine,registry,{"account":hashlib.sha256(token.encode()).hexdigest()},100,200)
            raw=json.dumps(body).encode()
            statuses=[]
            response=app({"REQUEST_METHOD":"POST","PATH_INFO":path,"HTTP_AUTHORIZATION":"Bearer "+auth,
                "CONTENT_LENGTH":str(len(raw)),"CONTENT_TYPE":"application/json","wsgi.input":io.BytesIO(raw)},
                lambda status,headers:statuses.append(status))
            return statuses[0],json.loads(b"".join(response))
        self.assertEqual(send("/prepare",{"action":"Rest"},"b"*43)[0],"401 Unauthorized")
        self.assertEqual(send("/prepare",{"action":"Rest","account":"other"},token)[0],"400 Bad Request")
        self.assertEqual(send("/prepare",{"action":"Rest"},token)[0],"200 OK")
        self.assertEqual(calls,[("account","Rest")])
        self.assertEqual(send("/receipt",{"request_id":"a"*64},token)[1],{"status":"UNKNOWN"})

        self.assertEqual(send("/receipt",{"request_id":"a"*64,"cancel_unsubmitted":True},token)[1],{"status":"CANCELLED"})
        self.assertEqual(send("/receipt",{"request_id":"a"*64,"cancel_unsubmitted":"true"},token)[0],"400 Bad Request")

if __name__=="__main__":unittest.main()
