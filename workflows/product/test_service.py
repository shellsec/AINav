"""Offline checks. Run python -B -X utf8 workflows/product/test_service.py."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from io import BytesIO
import json
import os
from pathlib import Path
import shutil
import tempfile
from threading import Barrier
import unittest
from unittest.mock import Mock, patch

from PIL import Image
import engine


class Offline(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.root = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        stack.enter_context(patch.dict(os.environ, {"AINAV_JOBS": str(self.root), "DEEPSEEK_API_KEY": ""}))
        stack.enter_context(patch("requests.sessions.Session.send", side_effect=AssertionError("Unexpected network")))
        self.executor = stack.enter_context(patch.object(engine, "execute", side_effect=AssertionError("Unexpected model")))


class CostsAndCloud(Offline):
    def setUp(self):
        super().setUp()
        self.plan = {"product": "蜜橘", "copy": "本机文案", "headline": "新品",
                     "captions": ["一", "二", "三"], "brief": "内部演示需求，不外发"}
        self.cloud_copy = "蜜橘上新啦，剥开一颗，和家人一起分享这份轻松的午后时光。"
        self.reply = {"model": "test", "usage": {"prompt_tokens": 100, "prompt_cache_hit_tokens": 40,
                      "completion_tokens": 30},
                      "choices": [{"message": {"content": json.dumps({"copy": self.cloud_copy})}}]}
        self.post = self.enter_mock(patch.object(engine.requests, "post"))
        self.post.return_value.json.return_value = self.reply
        os.environ["DEEPSEEK_API_KEY"] = "fixture-only"

    def enter_mock(self, context):
        self.addCleanup(context.stop)
        return context.start()

    def test_cost_includes_all_inputs_and_allows_loss(self):
        result = engine.cost(3600, 0.5)
        self.assertEqual(set(result["breakdown"]), {"labor", "depreciation", "platform", "electricity", "other", "api"})
        for key, expected in {"labor": 35, "depreciation": 20, "platform": 39.9, "electricity": 0.18,
                              "other": 15, "api": 0.5}.items():
            self.assertAlmostEqual(result["breakdown"][key], expected)
        self.assertEqual(result["total"], 110.58)
        self.assertEqual(result["net"], 288.42)
        self.assertLess(engine.cost(0, 0, dict(engine.DEFAULTS, price=1))["net"], 0)

    def test_hybrid_shares_product_only_and_bills_cache_hit_separately(self):
        engine.save(self.root, "plan.json", self.plan)
        result = engine.write_order(self.root, True)
        self.post.assert_called_once()
        args, kwargs = self.post.call_args
        self.assertEqual(args[0], "https://api.deepseek.com/chat/completions")
        self.assertFalse(kwargs["allow_redirects"])
        messages = kwargs["json"]["messages"]
        self.assertEqual(json.loads(messages[-1]["content"]), {"品名": "蜜橘"})
        for name in ("copy", "brief"):
            self.assertNotIn(self.plan[name], json.dumps(kwargs["json"], ensure_ascii=False))
        self.assertEqual(result["api"]["cny"], 0.0003616)
        self.assertEqual((result["api"]["hit"], result["api"]["miss"], result["api"]["output"]), (40, 60, 30))
        self.assertEqual((result["localCopy"], result["copy"]), ("本机文案", self.cloud_copy))
        self.assertNotIn("fixture-only", (self.root/"plan.json").read_text("utf8"))

    def test_review_and_local_mode_skip_cloud(self):
        for hybrid, warnings in [(True, ["请复核"]), (False, [])]:
            engine.save(self.root, "plan.json", dict(self.plan, warnings=warnings))
            result = engine.write_order(self.root, hybrid)
            self.assertEqual(result["api"]["cny"], 0)
            self.assertEqual(result["copy"], self.plan["copy"])
        self.post.assert_not_called()

    def test_invalid_product_and_invalid_cloud_copy_rejected(self):
        with self.assertRaises(ValueError):
            engine.rewrite(dict(self.plan, product=""))
        self.post.assert_not_called()
        for text in ["其他商品的介绍，未提到本单品名。", "蜜橘", "本期蜜橘推荐详情 <不允许的标签>"]:
            self.reply["choices"][0]["message"]["content"] = json.dumps({"copy": text})
            with self.assertRaises(ValueError):
                engine.rewrite(self.plan)
        self.assertEqual(self.plan["copy"], "本机文案")


class LocalService(Offline):
    def setUp(self):
        super().setUp()
        # Delay import so the module's startup directory is also a private test folder.
        import server
        self.s = server
        stack = ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.object(server, "STATE", self.root))
        stack.enter_context(patch.object(server, "jobs", {}))
        stack.enter_context(patch.dict(server.app.config, TESTING=True))
        self.thread = stack.enter_context(patch.object(server, "Thread"))
        self.ready = stack.enter_context(patch.object(server, "n8n_ready", return_value=True))
        self.produce = stack.enter_context(patch.object(server, "run_step"))
        self.produce.side_effect = lambda folder, stage, hybrid: (
            {"api": {"cny": 0.25 if hybrid else 0}, "warnings": []} if stage == "plan" else {})
        self.http = server.app.test_client()
        self.url = "http://" + server.HOST
        self.headers = {"Origin": self.url, "X-AINav": "studio"}

    def submit(self, image=True, headers=None, **values):
        data = dict({"brief": "演示蜜橘上新"}, **values)
        if image is True:
            # A transparent fixture exercises normalization to an opaque RGB JPEG.
            f = BytesIO()
            Image.new("RGBA", (200, 200), (1, 2, 3, 0)).save(f, "PNG")
            f.seek(0)
            data["image"] = (f, "fruit.png")
        elif isinstance(image, bytes):
            data["image"] = (BytesIO(image), "fruit.png")
        return self.http.post("/api/jobs", base_url=self.url, data=data,
                              headers=self.headers if headers is None else headers)

    def accepted(self, **values):
        result = self.submit(**values)
        self.assertEqual(result.status_code, 202)
        self.assertEqual(set(result.json), {"job"})
        self.thread.return_value.start.assert_called_once()
        self.key = result.json["job"]
        self.record = self.s.jobs[self.key]
        self.folder = self.root/self.key

    def report(self):
        response = self.http.get("/api/jobs/"+self.key, base_url=self.url)
        try:
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            self.assertNotIn(self.record["token"], response.get_data(as_text=True))
            return response.json
        finally:
            response.close()

    def callback(self, stage, token=None, **kwargs):
        return self.http.post("/internal/step", base_url=self.url, json={
            "job": self.key, "token": self.record["token"] if token is None else token, "stage": stage}, **kwargs)

    def test_progress_is_a_closed_snapshot_during_transition(self):
        self.accepted()
        response = self.http.get("/api/jobs/"+self.key+"/report.json",base_url=self.url,buffered=False)
        try:
            self.assertEqual(self.callback("plan").status_code,200)
            self.assertEqual(response.json["steps"],[])
            self.assertEqual(self.report()["steps"][0]["name"],"plan")
        finally:
            response.close()
        self.s.jobs.clear()
        self.assertEqual(self.report()["status"],"failed")

    def test_retry_temporary_file_lock(self):
        self.accepted()
        original = Path.replace
        tried = []
        def flaky(src,dst):
            tried.append(src)
            if len(tried)==1:
                raise PermissionError("Temporary file lock")
            return original(src,dst)
        with patch.object(Path,"replace",flaky),patch.object(engine,"sleep") as delay:
            self.s.dump(self.key)
        delay.assert_called_once()
        self.assertEqual(len(tried),2)

    def test_distinguish_request_failures_without_exposing_private_content(self):
        for ex,status in [(self.s.DecisionServiceError(429),429),(self.s.DecisionServiceError(500),503),
                          (self.s.requests.Timeout("private-data"),504),(self.s.requests.ConnectionError("private-data"),503)]:
            with patch.object(self.s,"decide",side_effect=ex):
                response=self.http.post("/api/decide",base_url=self.url,headers=self.headers,
                                        json={"brief":"桌面收音机建模","engine":"mobius"})
                self.assertEqual(response.status_code,status)
                self.assertNotIn("private-data",response.json["error"])

    def test_request_checks_and_storage(self):
        self.assertEqual(self.http.get("/api/status", base_url="http://invalid.test").status_code, 403)
        self.assertEqual(self.http.get("/api/status", base_url=self.url,
                                       headers={"Sec-Fetch-Site": "cross-site"}).status_code, 403)
        self.assertEqual(self.submit(headers={}).status_code, 403)
        for opts in [dict(brief="短"), dict(brief="字"*601), dict(route="custom"), dict(mode="invalid"),
                     dict(image=False), dict(image=b"broken"), dict(mode="hybrid", consent="yes")]:
            self.assertEqual(self.submit(**opts).status_code, 400)
        os.environ["DEEPSEEK_API_KEY"] = "fixture-only"
        self.assertEqual(self.submit(mode="hybrid").status_code, 400)
        self.ready.return_value = False
        self.assertEqual(self.submit().status_code, 409)
        self.thread.assert_not_called()
        self.accepted(route="direct")
        self.assertEqual(self.submit(route="direct").status_code, 409)
        self.assertEqual(self.report()["status"], "queued")
        with Image.open(self.folder/"input.jpg") as img:
            self.assertEqual((img.format, img.mode, img.getpixel((0, 0))), ("JPEG", "RGB", (255, 255, 255)))
        self.assertEqual(self.callback("plan").status_code, 403)

    def test_callback_authentication_sequence_and_delivery_gate(self):
        os.environ["DEEPSEEK_API_KEY"] = "fixture-only"
        self.accepted(mode="hybrid", consent="yes")
        for token in ("bad", "0"*64, 123):
            self.assertEqual(self.callback("plan", token).status_code, 403)
        self.assertEqual(self.callback("plan", headers={"Origin": self.url}).status_code, 403)
        self.assertEqual(self.callback("plan", headers={"Sec-Fetch-Mode": "cors"}).status_code, 403)
        self.assertEqual(self.callback("visual").status_code, 409)
        self.produce.assert_not_called()
        path = "/api/jobs/"+self.key+"/"
        self.assertEqual(self.http.get(path+"request.json", base_url=self.url).status_code, 404)
        (self.folder/"delivery.zip").write_bytes(b"fixture")
        self.assertEqual(self.http.get(path+"delivery.zip", base_url=self.url).status_code, 409)
        for i,stage in enumerate(engine.STAGES):
            result = self.callback(stage)
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json, {"job":self.key, "token":self.record["token"]})
            self.assertEqual(self.callback(stage).status_code, 409)
            data = self.report()
            self.assertEqual([x["name"] for x in data["steps"]], list(engine.STAGES[:i+1]))
            self.assertEqual(data["status"], "done" if stage=="pack" else "queued")
        self.assertEqual(self.produce.call_count, len(engine.STAGES))
        self.assertEqual(data["cost"]["breakdown"]["api"], 0.25)
        with self.http.get(path+"delivery.zip", base_url=self.url) as response:
            self.assertEqual(response.get_data(), b"fixture")

    def test_review_stops_production(self):
        self.accepted()
        self.produce.side_effect = None
        self.produce.return_value = {"warnings": ["需确认"]}
        self.assertEqual(self.callback("plan").status_code, 409)
        self.assertEqual(self.report()["status"], "review")
        self.assertEqual(self.callback("visual").status_code, 409)
        self.produce.assert_called_once()

    def test_direct_failure_stops_and_redacts_internal_errors(self):
        self.accepted(route="direct")
        self.produce.side_effect = RuntimeError("private-fixture")
        with self.assertLogs(self.s.app.logger, level="WARNING"):
            self.s.drive(self.key)
        report = self.report()
        self.assertEqual(report["status"], "failed")
        self.assertNotIn("private-fixture", report["error"])
        self.produce.assert_called_once()

    def test_webhook_rejection_does_not_duplicate_or_fallback(self):
        self.accepted()
        with patch.object(self.s.loops,"post",return_value=Mock(status_code=503)) as post:
            self.s.drive(self.key)
        self.assertEqual(self.report()["status"], "failed")
        self.assertEqual(set(post.call_args.kwargs["json"]), {"job","token"})
        self.produce.assert_not_called()

    def test_persisted_key_replays_without_webhook_or_new_generation(self):
        for key in ("", "0"*31, "1"*33, "A"*32, "../"+"1"*29):
            self.assertEqual(self.submit(headers={**self.headers,"X-Order-Key":key}).status_code,400)
        self.headers["X-Order-Key"]="a1"*16
        self.accepted()
        self.assertNotEqual(self.key,self.headers["X-Order-Key"])
        self.assertNotIn("consent",self.report())
        self.assertNotIn("submissionSha256",self.report())
        self.assertNotIn(self.headers["X-Order-Key"],(self.folder/"request.json").read_text("utf8"))
        self.ready.return_value=False
        for restart in (False,True):
            if restart:
                self.s.jobs.clear()
            result=self.submit()
            self.assertEqual(result.status_code,202)
            self.assertEqual(result.json,{"job":self.key})
        self.assertEqual(self.report()["status"],"failed")
        self.ready.assert_called_once()
        self.thread.return_value.start.assert_called_once()
        self.assertEqual(len(list(self.root.iterdir())),1)
        (self.folder/"request.json").write_text("{",encoding="utf8")
        self.assertEqual(self.submit().status_code,409)
        self.thread.return_value.start.assert_called_once()

    def test_order_key_rejects_changed_input_and_consent_after_restart(self):
        self.headers["X-Order-Key"]="2"*32
        self.accepted(route="direct")
        self.s.jobs.clear()
        other=BytesIO()
        # Distinct raw bytes despite the same normalized white JPEG.
        Image.new("RGBA",(200,200),(4,5,6,0)).save(other,"PNG")
        for change in ({"brief":"演示梨子上新"},{"brief":" 演示蜜橘上新"},{"image":other.getvalue()},
                       {"route":"n8n"},{"mode":"hybrid"},{"decision":"mobius"},{"consent":"yes"}):
            with self.subTest(change=next(iter(change))):
                result=self.submit(**{"route":"direct",**change})
                self.assertEqual(result.status_code,409)
        self.thread.return_value.start.assert_called_once()
        self.assertEqual(len(list(self.root.iterdir())),1)
        self.headers["X-Order-Key"]="3"*32
        result=self.submit(route="direct")
        self.assertEqual(result.status_code,202)
        self.assertNotEqual(result.json["job"],self.key)

    def test_hybrid_consent_is_recorded_without_secret(self):
        os.environ["DEEPSEEK_API_KEY"]="fixture-only"
        self.headers["X-Order-Key"]="be"*16
        self.accepted(mode="hybrid",consent="yes")
        report=self.report()
        self.assertEqual(report["consent"],{"scope":"product_name_only","provider":"DeepSeek","at":report["start"]})
        self.assertNotIn("fixture-only",json.dumps(report))
        self.s.jobs.clear()
        os.environ["DEEPSEEK_API_KEY"]=""
        self.assertEqual(self.submit(mode="hybrid").status_code,409)
        self.assertEqual(self.submit(mode="hybrid",consent="yes").json,{"job":self.key})
        self.thread.return_value.start.assert_called_once()

    def test_concurrent_submissions_share_one_execution(self):
        self.headers["X-Order-Key"]="ab"*16
        sync=Barrier(2,timeout=5)
        self.ready.side_effect=lambda: sync.wait()>=0
        with ThreadPoolExecutor(max_workers=2) as workers:
            results=list(workers.map(lambda _:self.submit(),range(2)))
        self.assertEqual([r.status_code for r in results],[202,202])
        self.assertEqual(results[0].json,results[1].json)
        self.thread.return_value.start.assert_called_once()
        self.assertEqual(len(self.s.jobs),1)

    def review_fixture(self):
        # Only the public example is copied, and always into a temporary job.
        examples=engine.HERE.parents[1]/"case-citrus"
        self.key="17"*16
        self.folder=self.root/self.key
        self.folder.mkdir()
        shutil.copyfile(examples/"mobius-actual.json",self.folder/"report.json")
        shutil.copyfile(examples/"mobius-delivery.zip",self.folder/"delivery.zip")
        self.approval_path="/api/jobs/"+self.key+"/approval"
        self.feedback={"sha256":engine.digest(self.folder/"delivery.zip"),"reviewer":" 审稿甲 ",
                       "verdict":"changes","note":" 请复核第三张商品边缘。 ","revision":0}

    def review_post(self, **changes):
        return self.http.post(self.approval_path,base_url=self.url,headers=self.headers,json={**self.feedback,**changes})

    def test_approval_revision_history_and_exact_artifact(self):
        self.review_fixture()
        before=engine.digest(self.folder/"report.json")
        initial=self.http.get(self.approval_path,base_url=self.url)
        self.assertEqual(initial.json,{"history":[],"revision":0})
        self.assertEqual(initial.headers["Cache-Control"],"no-store")
        self.assertFalse((self.folder/"approval.json").exists())
        first=self.review_post()
        self.assertEqual(first.status_code,200)
        self.assertEqual(first.json["revision"],1)
        event=first.json["history"][0]
        self.assertEqual(event,dict(at=event["at"],reviewer="审稿甲",verdict="changes",
                         note=self.feedback["note"].strip(),sha256=self.feedback["sha256"]))
        self.assertEqual(self.review_post().status_code,409)
        self.assertEqual(self.review_post(revision=1,sha256="f"*64).status_code,409)
        self.s.jobs.clear()
        final=self.review_post(revision=1,verdict="approved",reviewer="复核乙",note="已核对原照片和交付范围。")
        self.assertEqual(final.status_code,200)
        self.assertEqual(final.json["revision"],2)
        self.assertEqual(final.json["history"][0],event)
        self.assertEqual(final.json["history"][1]["verdict"],"approved")
        self.assertEqual(self.http.get(self.approval_path,base_url=self.url).json,final.json)
        self.assertEqual(self.http.get(self.approval_path+".json",base_url=self.url).status_code,404)
        self.assertEqual(engine.digest(self.folder/"report.json"),before)
        self.assertEqual(engine.digest(self.folder/"delivery.zip"),self.feedback["sha256"])
        # A different valid pair has exactly the same members but is a new ZIP.
        examples=engine.HERE.parents[1]/"case-citrus"
        for name in ("delivery.zip","report.json"):
            shutil.copyfile(examples/name,self.folder/name)
        self.assertEqual(self.http.get(self.approval_path,base_url=self.url).status_code,409)
        self.assertEqual(self.review_post(revision=2,sha256=engine.digest(self.folder/"delivery.zip")).status_code,409)

    def test_approval_requires_valid_local_request_and_finished_verified_order(self):
        self.accepted()
        self.assertEqual(self.http.get("/api/jobs/"+self.key+"/approval",base_url=self.url).status_code,409)
        self.assertEqual(self.http.get("/api/jobs/invalid/approval",base_url=self.url).status_code,404)
        self.review_fixture()
        self.assertEqual(self.http.post(self.approval_path,base_url=self.url,json=self.feedback).status_code,403)
        self.assertEqual(self.http.post(self.approval_path,base_url=self.url,headers=self.headers,json=[]).status_code,400)
        for change in ({"reviewer":" "},{"reviewer":"甲"*41},{"reviewer":"a\nb"},{"note":""},{"note":"x"*301},
                       {"verdict":"sent"},{"revision":True},{"revision":-1},{"sha256":"wrong"}):
            self.assertEqual(self.review_post(**change).status_code,400)
        bad=engine.read(self.folder,"report.json")
        bad["plan"]["warnings"]=["请核对"]
        engine.save(self.folder,"report.json",bad)
        self.assertEqual(self.review_post().status_code,409)
        bad["plan"]["warnings"]=[]
        engine.save(self.folder,"report.json",bad)
        with (self.folder/"delivery.zip").open("ab") as archive:
            archive.write(b"tampered")
        self.assertEqual(self.review_post().status_code,409)
        self.assertFalse((self.folder/"approval.json").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
