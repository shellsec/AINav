"""Offline checks for the loopback decision adapter. No weights or package installs needed."""
from http.client import HTTPConnection
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

import mobius_api as api


QUESTION={"type":"choice","instructions":"应分到哪个团队？",
          "criteria":{"product":"商品上新","game":"小游戏开发"}}
REQUEST={"model":api.MODEL,"state":"商品上新",
         "questions":{"team":QUESTION,"rush":{"type":"noul","instructions":"是否加急？"}}}


class LocalAdapter(unittest.TestCase):
    def test_text_only(self):
        self.assertEqual(api.validate_request(REQUEST),(REQUEST["state"],REQUEST["questions"]))
        for change in ({"model":"other"},{"state":"  "},{"state":"x"*4097},{"state":{"a":1}},
                       {"assets":["file://asset"]},{"roles":{}},{"questions":{}},
                       {"questions":{"a":dict(QUESTION,type="open")}},
                       {"questions":{"a":dict(QUESTION,criteria={"x":"x"})}},
                       {"questions":{"a":dict(QUESTION,criteria={"x":"x","y":2})}},
                       {"questions":{"a":dict(QUESTION,type="noul")}},
                       {"questions":{"bad.name":QUESTION}}):
            with self.subTest(keys=list(change)), self.assertRaises(ValueError):
                api.validate_request(dict(REQUEST,**change))

    def test_changed_code_stops_before_import(self):
        with tempfile.TemporaryDirectory() as directory:
            name="modeling_mobius.py"
            path=Path(directory)/name
            with self.assertRaises(FileNotFoundError):
                api.verified(path.parent,name)
            path.write_bytes(b"#"*api.META["files"][name]["bytes"])
            with self.assertRaises(ValueError):
                api.verified(path.parent,name)

    def test_http_rejections(self):
        with api.ThreadingHTTPServer((api.HOST,0),api.Handler) as server, \
                patch.object(api,"PORT",server.server_port):
            thread=threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                def check(code,body=REQUEST,**headers):
                    client=HTTPConnection(api.HOST,api.PORT,timeout=3)
                    try:
                        client.request("POST","/v1/decisions",json.dumps(body),
                            headers={"Content-Type":"application/json",**headers})
                        self.assertEqual(client.getresponse().status,code)
                    finally:
                        client.close()
                check(403,Host="nonlocal.example")
                check(403,Origin="https://example.org")
                check(415,**{"Content-Type":"text/plain"})
                check(413,{"state":"a"*(api.LIMIT+1)})
                with api.CAPACITY:
                    check(429)
            finally:
                server.shutdown()
                thread.join(timeout=3)


if __name__=="__main__":
    unittest.main()
