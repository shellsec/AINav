"""Offline regression tests. Run python -B -X utf8 workflows/product/test_decision.py."""
from contextlib import ExitStack
import json
import os
import subprocess
import unittest
from unittest.mock import patch

import requests

import decision


BRIEF = "台灯上新，6张主图，15秒竖片，普通话，预算399元"
DRAFT = "台灯上新。给书桌留一点光。"


class OfflineDecision(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.dict(os.environ, {"DEEPSEEK_API_KEY": "test-secret"}))
        # Intercept prepared HTTP requests, including accidental requests to other URLs.
        self.send = stack.enter_context(patch.object(requests.Session, "send", autospec=True))
        self.node = stack.enter_context(patch.object(decision.subprocess, "run"))
        self.send.side_effect = AssertionError("Unexpected HTTP call")
        self.node.side_effect = AssertionError("Unexpected model process")

    def qwen_reply(self, route="product", unsupported=False):
        output = json.dumps({"route": route, "unsupported": unsupported})
        self.node.side_effect = None
        self.node.return_value = subprocess.CompletedProcess(["node"], 0, "loading\n" + output + "\n")

    def mobius_reply(self, route="product", score=.95, extra=0, unsupported=None, **overrides):
        answers = {"team": {"choice": route, "confidence": score}, "review": {"noul": extra}}
        if unsupported is not None:
            answers["unsupported"] = {"noul": unsupported}
        payload = dict({"model": decision.MODEL, "answers": answers}, **overrides)
        response = requests.Response()
        response.status_code = 200
        response._content = json.dumps(payload).encode("utf8")
        self.send.side_effect = None
        self.send.return_value = response
        return response

    def test_unknown_engine_fails_before_io(self):
        for engine in ("", "auto", "cloud", None):
            with self.subTest(engine=engine), self.assertRaises(ValueError):
                decision.decide(BRIEF, engine=engine)
        self.node.assert_not_called()
        self.send.assert_not_called()

    def test_default_qwen_sends_normalized_text_without_provider_key(self):
        self.qwen_reply()
        result = decision.decide("  台灯上新，预算￥３９９元  ", DRAFT)
        self.node.assert_called_once()
        args, options = self.node.call_args
        self.assertEqual(args[0][0], "node")
        self.assertTrue(args[0][1].endswith("decision.mjs"))
        self.assertNotIn("DEEPSEEK_API_KEY", options["env"])
        self.assertEqual(json.loads(options["input"]), {"需求": "台灯上新,预算¥399元", "草稿": DRAFT})
        self.assertEqual(result["action"], "produce")
        self.assertEqual(result["checks"]["budget"], 399)
        self.assertIsNone(result["score"])
        self.assertIsNone(result["checks"]["extra"])
        self.assertIs(result["checks"]["unsupported"], False)
        self.assertGreaterEqual(result["seconds"], 0)
        self.send.assert_not_called()

    def test_qwen_keyword_correction_keeps_model_prediction(self):
        self.qwen_reply("other")
        for brief, route in [("门店自提小程序", "shop"), ("会员Ｈ５游戏", "game"),
                             ("做一集微短剧", "drama"), (BRIEF, "product")]:
            with self.subTest(brief=brief):
                result = decision.decide(brief)
                self.assertEqual(result["route"], route)
                self.assertEqual(result["checks"]["modelRoute"], "other")
                self.assertEqual(result["checks"]["keywords"], [route])
                self.assertEqual(result["action"], "produce" if route == "product" else "route")
        self.assertEqual(decision.decide("想做点东西")["action"], "review")

    def test_ambiguous_and_incompatible_requests_stop_production(self):
        self.qwen_reply()
        for brief in ("请帮忙看看", "上新文案加一款小游戏", "台灯上新，预算398.99元",
                      "台灯上新，7张图", "台灯上新，30秒广告", "台灯上新，不要配音",
                      "台灯上新，加急", "台灯上新，横版广告", "台灯上新，无授权"):
            with self.subTest(brief=brief):
                result = decision.decide(brief)
                self.assertEqual(result["action"], "review")
                self.assertTrue(result["reasons"])
        self.assertEqual(decision.decide("上新文案，商品售价99元，制作费399元")["action"], "produce")

    def test_claim_checks_do_not_rely_on_model_alone(self):
        self.qwen_reply()
        result = decision.decide(BRIEF, "台灯包邮，保证用满3年。")
        self.assertEqual(result["action"], "review")
        self.assertCountEqual(result["checks"]["unverified"], ["包邮", "保证", "3年"])
        self.assertEqual(decision.decide("台灯上新，明确包邮", "台灯包邮")["action"], "produce")
        self.qwen_reply(unsupported=True)
        self.assertEqual(decision.decide(BRIEF, DRAFT)["action"], "review")
        self.assertIsNone(decision.decide(BRIEF)["checks"]["unsupported"])

    def test_claims_require_whole_values_and_the_right_context(self):
        self.qwen_reply()
        cases = [
            ("茶叶商品上新，每袋150克", "茶叶每袋50克"),
            ("蜜橘上新，预算399元", "蜜橘仅99元"),
            ("蜜橘上新，预算399元", "蜜橘仅399元"),
            ("蜜橘上新，不包邮", "蜜橘包邮"),
            ("台灯上新，不支持终身保修", "台灯终身保修"),
            (BRIEF, "台灯省５０％"),
            (BRIEF, "这款台灯采用进口灯珠"),
            (BRIEF, "护眼台灯上新了"),
            (BRIEF, "台灯终身保修"),
        ]
        for brief, draft in cases:
            with self.subTest(draft=draft):
                result = decision.decide(brief, draft)
                self.assertEqual(result["action"], "review")
                self.assertTrue(result["checks"]["unverified"])
        for brief, draft in [("茶叶商品上新，每袋150克", "茶叶每袋150克"),
                             ("蜜橘上新，商品售价99元，预算399元", "蜜橘仅99元")]:
            with self.subTest(draft=draft):
                self.assertEqual(decision.decide(brief, draft)["action"], "produce")

    def test_budget_accepts_thousands_separator(self):
        self.qwen_reply()
        result = decision.decide("台灯上新，6张方图，15秒短片，预算3,000元")
        self.assertEqual(result["checks"]["budget"], 3000)
        self.assertEqual(result["action"], "produce")

    def test_input_photo_is_not_an_output_size_request(self):
        self.qwen_reply()
        self.assertEqual(decision.decide("蜜橘上新，附1张实拍图，做6张主图")["action"], "produce")

    def test_additional_deliverables_and_revisions_require_review(self):
        self.qwen_reply()
        for extra in ("另做3张横图", "另做30秒短片", "含3轮修改"):
            with self.subTest(extra=extra):
                result = decision.decide(BRIEF + "，" + extra)
                self.assertEqual(result["action"], "review")
                self.assertTrue(result["reasons"])

    def test_qwen_malformed_or_failed_output_never_calls_mobius(self):
        for route, unsupported in [("invalid", False), ("product", 0), ("product", "false")]:
            self.qwen_reply(route, unsupported)
            with self.subTest(route=route, unsupported=unsupported), self.assertRaises(ValueError):
                decision.decide(BRIEF, DRAFT)
        self.node.side_effect = subprocess.TimeoutExpired("node", 100)
        with self.assertRaises(subprocess.TimeoutExpired):
            decision.decide(BRIEF)
        self.send.assert_not_called()

    def test_mobius_request_stays_local_and_asks_only_applicable_questions(self):
        for draft in ("", DRAFT):
            with self.subTest(draft=draft):
                self.mobius_reply(unsupported=.1 if draft else None)
                result = decision.decide(BRIEF, draft, "mobius")
                self.assertEqual(result["engine"], decision.MODEL)
                self.assertEqual(result["action"], "produce")
                self.assertEqual(result["checks"]["unsupported"], .1 if draft else None)
                (session, request), options = self.send.call_args
                self.assertFalse(session.trust_env)
                self.assertFalse(options["allow_redirects"])
                self.assertNotIn("Authorization", request.headers)
                self.assertEqual(request.url, "http://127.0.0.1:8899/v1/decisions")
                self.assertEqual(request.method, "POST")
                payload = json.loads(request.body)
                self.assertEqual(payload["model"], decision.MODEL)
                self.assertEqual(json.loads(payload["state"]), {"需求": BRIEF.replace("，", ","), "草稿": draft})
                questions = payload["questions"]
                expected = {"team": "choice", "review": "noul"}
                if draft:
                    expected["unsupported"] = "noul"
                self.assertEqual({k: q["type"] for k, q in questions.items()}, expected)
                self.assertEqual(set(questions["team"]["criteria"]), {"shop", "game", "drama", "product", "blender", "other"})
        self.node.assert_not_called()

    def test_mobius_threshold_boundaries(self):
        for score, extra, unsupported, expected in [
            (1, 0, 0, "produce"), (.85, .499, .499, "produce"), (.849, 0, 0, "review"),
            (.95, .5, 0, "review"), (.95, 0, .5, "review"), (0, 1, 1, "review")
        ]:
            with self.subTest(score=score, extra=extra, unsupported=unsupported):
                self.mobius_reply(score=score, extra=extra, unsupported=unsupported)
                result = decision.decide(BRIEF, DRAFT, "mobius")
                self.assertEqual(result["score"], score)
                self.assertEqual(result["action"], expected)
                self.assertEqual(bool(result["reasons"]), expected == "review")

    def test_blender_requires_asset_handoff_instead_of_product_generation(self):
        self.qwen_reply("product")
        result=decision.decide("桌面收音机外观建模，交 Blender 源文件和 GLB。")
        self.assertEqual((result["route"], result["action"]),("blender","route"))
        self.assertEqual(decision.decide("蜜橘上新和礼盒三维建模")["action"],"review")

    def test_mobius_route_mismatch_triggers_review_instead_of_override(self):
        self.mobius_reply(route="game", score=1)
        result = decision.decide(BRIEF, engine="mobius")
        self.assertEqual(result["route"], "game")
        self.assertEqual(result["checks"]["keywords"], ["product"])
        self.assertEqual(result["action"], "review")
        self.assertEqual(decision.decide("做个小游戏", engine="mobius")["action"], "route")

    def test_mobius_invalid_responses_fail_without_substitution(self):
        for invalid in [dict(model="unrelated"), dict(route="unknown"), dict(score=False),
                        dict(score=-1), dict(score=1.01), dict(score=float("nan")), dict(extra="0.25"),
                        dict(extra=float("inf")), dict(unsupported=True), dict(unsupported=None)]:
            with self.subTest(invalid=invalid), self.assertRaises((ValueError, KeyError)):
                self.mobius_reply(**{"unsupported": 0, **invalid})
                decision.decide(BRIEF, DRAFT, "mobius")
        response = self.mobius_reply()
        response._content = json.dumps({"answers": response.json()["answers"]}).encode("utf8")
        with self.assertRaises((ValueError, KeyError)):
            decision.decide(BRIEF, engine="mobius")
        response._content = b"not json"
        with self.assertRaises(ValueError):
            decision.decide(BRIEF, engine="mobius")
        self.node.assert_not_called()

    def test_mobius_http_failures_do_not_retry_or_switch_engines(self):
        for status in (302, 429, 503):
            with self.subTest(status=status), self.assertRaises(ValueError):
                self.mobius_reply().status_code = status
                decision.decide(BRIEF, engine="mobius")
        self.send.side_effect = requests.Timeout()
        with self.assertRaises(requests.Timeout):
            decision.decide(BRIEF, engine="mobius")
        self.assertEqual(self.send.call_count, 4)
        self.node.assert_not_called()


if __name__ == "__main__":
    unittest.main(verbosity=2)
