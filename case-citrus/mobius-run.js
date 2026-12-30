window.citrusMobius = {
  "brief": "水果店上新一款蜜橘，请写一份清新的商品文案，做6张方形场景图和15秒竖屏短片，含普通话配音，预算399元，含1轮修改，3个工作日交付。",
  "route": "n8n",
  "mode": "local",
  "decisionEngine": "mobius",
  "start": "2026-12-30T04:18:27.324+00:00",
  "steps": [
    {
      "name": "plan",
      "start": "2026-12-30T04:18:27.746+00:00",
      "end": "2026-12-30T04:18:57.269+00:00",
      "seconds": 29.531
    },
    {
      "name": "visual",
      "start": "2026-12-30T04:18:57.278+00:00",
      "end": "2026-12-30T04:19:25.428+00:00",
      "seconds": 28.156
    },
    {
      "name": "voice",
      "start": "2026-12-30T04:19:25.439+00:00",
      "end": "2026-12-30T04:19:47.346+00:00",
      "seconds": 21.906
    },
    {
      "name": "video",
      "start": "2026-12-30T04:19:47.358+00:00",
      "end": "2026-12-30T04:20:17.420+00:00",
      "seconds": 30.062
    },
    {
      "name": "pack",
      "start": "2026-12-30T04:20:17.430+00:00",
      "end": "2026-12-30T04:20:20.743+00:00",
      "seconds": 3.313
    }
  ],
  "status": "done",
  "active": null,
  "inputSha256": "cf065490b9bf544e0c8a05e51bd7f09ba21ea91fea302952f27837d5db5e6418",
  "inputSeconds": 0.375,
  "activeAt": "2026-12-30T04:20:17.430+00:00",
  "plan": {
    "product": "蜜橘",
    "headline": "清新的蜜橘香",
    "copy": "阳光透过窗户洒在桌面上，我轻轻咬了一口蜜橘，清甜的香气扑鼻而来。每一口都是自然的馈赠。",
    "captions": [
      "阳光透过窗户洒在桌面上。",
      "我轻轻咬了一口蜜橘。",
      "清新的蜜橘香，自然的味道。"
    ],
    "price": 399,
    "budget": 399,
    "request": {
      "budget": 399,
      "images": 6,
      "duration": 15,
      "revisions": 1,
      "days": 3
    },
    "scope": {
      "images": 6,
      "duration": 15,
      "ratio": "9:16",
      "voice": "普通话",
      "revisions": 1,
      "days": 3
    },
    "tasks": [
      "确认商品、授权与套餐范围",
      "出具报价和制作清单",
      "商品上新文案及三段口播",
      "制作 6 张方形场景图",
      "普通话配音与字幕对时",
      "制作 15 秒竖屏短片",
      "检查文件规格并打包",
      "对照实物终审，确认后交付"
    ],
    "warnings": [],
    "checks": [
      "确认商品名称、形状、颜色与实拍一致",
      "逐句复核文案、字幕、配音读法与音画同步",
      "确认照片、品牌和音色授权及保留期限",
      "确认报价、交期、修改范围后再外发"
    ],
    "status": "待终审",
    "model": "Qwen3-0.6B Q8_0",
    "engine": "node-llama-cpp 3.22.5",
    "device": "CPU",
    "threads": 10,
    "extracted": {
      "product": "蜜橘",
      "style": "清新的",
      "scene": "方形场景图"
    },
    "draft": {
      "title": "清新的蜜橘香",
      "body": "阳光透过窗户洒在桌面上，我轻轻咬了一口蜜橘，清甜的香气扑鼻而来。这是我的日常场景，每一口都是自然的馈赠。",
      "line1": "阳光透过窗户洒在桌面上，我轻轻咬了一口蜜橘，清甜的香气扑鼻而来。",
      "line2": "这是我的日常场景，每一口都是自然的馈赠。",
      "line3": "清新的蜜橘香，自然的味道。"
    },
    "patched": [
      "line1",
      "line2"
    ],
    "steps": [
      {
        "name": "导入运行库",
        "start": "2026-12-30T04:18:27.869Z",
        "end": "2026-12-30T04:18:28.548Z",
        "elapsedS": 0.6793
      },
      {
        "name": "初始化 CPU",
        "start": "2026-12-30T04:18:28.548Z",
        "end": "2026-12-30T04:18:28.586Z",
        "elapsedS": 0.0381
      },
      {
        "name": "加载千问",
        "start": "2026-12-30T04:18:28.586Z",
        "end": "2026-12-30T04:18:29.606Z",
        "elapsedS": 1.0195
      },
      {
        "name": "提取需求",
        "start": "2026-12-30T04:18:29.606Z",
        "inputTokens": 133,
        "outputTokens": 26,
        "generateS": 1.7384,
        "tokensPerSecond": 14.96,
        "end": "2026-12-30T04:18:31.776Z",
        "elapsedS": 2.17
      },
      {
        "name": "撰写文案与口播",
        "start": "2026-12-30T04:18:31.779Z",
        "inputTokens": 162,
        "outputTokens": 118,
        "generateS": 4.504,
        "tokensPerSecond": 26.2,
        "end": "2026-12-30T04:18:36.447Z",
        "elapsedS": 4.6677
      }
    ],
    "tokensPerSecond": 23.07,
    "start": "2026-12-30T04:18:27.866Z",
    "end": "2026-12-30T04:18:36.647Z",
    "elapsedS": 8.7814,
    "decision": {
      "engine": "vllm-sr/mobius-1-flash-INT4",
      "route": "product",
      "action": "produce",
      "score": 0.9985541998017511,
      "reasons": [],
      "checks": {
        "unsupported": 0.022781162735952157,
        "extra": 0.04916972743425602,
        "unverified": [],
        "budget": 399.0,
        "modelRoute": "product",
        "keywords": [
          "product"
        ]
      },
      "seconds": 20.5666
    },
    "api": {
      "cny": 0
    }
  },
  "seconds": 113.422,
  "visual": {
    "model": "U²-NetP + Depth Anything V2 Small + LCM DreamShaper v7 INT8",
    "engine": "ONNX Runtime CPU + C++ OpenMP + OpenVINO",
    "device": "CPU",
    "method": "实拍分割、相对深度、三维布景、接触阴影，第 5 张使用本地扩散背景",
    "start": "2026-12-30T04:18:57.727+00:00",
    "end": "2026-12-30T04:19:25.360+00:00",
    "seconds": 27.6343,
    "shots": [
      {
        "id": 1,
        "title": "青影展台",
        "path": "photos/01.jpg",
        "seconds": 0.3381
      },
      {
        "id": 2,
        "title": "近看纹理",
        "path": "photos/02.jpg",
        "seconds": 0.3013
      },
      {
        "id": 3,
        "title": "窗边午后",
        "path": "photos/03.jpg",
        "seconds": 0.3072
      },
      {
        "id": 4,
        "title": "暖调几何",
        "path": "photos/04.jpg",
        "seconds": 0.3246
      },
      {
        "id": 5,
        "title": "自然天光",
        "path": "photos/05.jpg",
        "seconds": 0.3329
      },
      {
        "id": 6,
        "title": "微距细节",
        "path": "photos/06.jpg",
        "seconds": 0.3801
      }
    ],
    "steps": [
      {
        "name": "U²-NetP · 轮廓提取",
        "start": "2026-12-30T04:18:57.764+00:00",
        "end": "2026-12-30T04:18:58.835+00:00",
        "seconds": 1.0701
      },
      {
        "name": "Depth Anything V2 Small · 相对深度",
        "start": "2026-12-30T04:18:58.835+00:00",
        "end": "2026-12-30T04:19:00.590+00:00",
        "seconds": 1.7558
      },
      {
        "name": "生成场景底图",
        "start": "2026-12-30T04:19:01.186+00:00",
        "end": "2026-12-30T04:19:21.681+00:00",
        "seconds": 20.4961
      },
      {
        "name": "编译本机渲染器",
        "start": "2026-12-30T04:19:21.683+00:00",
        "end": "2026-12-30T04:19:23.375+00:00",
        "seconds": 1.6926
      },
      {
        "name": "青影展台",
        "start": "2026-12-30T04:19:23.375+00:00",
        "end": "2026-12-30T04:19:23.713+00:00",
        "seconds": 0.3381
      },
      {
        "name": "近看纹理",
        "start": "2026-12-30T04:19:23.713+00:00",
        "end": "2026-12-30T04:19:24.015+00:00",
        "seconds": 0.3013
      },
      {
        "name": "窗边午后",
        "start": "2026-12-30T04:19:24.015+00:00",
        "end": "2026-12-30T04:19:24.321+00:00",
        "seconds": 0.3072
      },
      {
        "name": "暖调几何",
        "start": "2026-12-30T04:19:24.323+00:00",
        "end": "2026-12-30T04:19:24.647+00:00",
        "seconds": 0.3246
      },
      {
        "name": "自然天光",
        "start": "2026-12-30T04:19:24.647+00:00",
        "end": "2026-12-30T04:19:24.980+00:00",
        "seconds": 0.3329
      },
      {
        "name": "微距细节",
        "start": "2026-12-30T04:19:24.980+00:00",
        "end": "2026-12-30T04:19:25.360+00:00",
        "seconds": 0.3801
      }
    ],
    "segment": {
      "width": 1757,
      "height": 1173,
      "foot": 0.324417,
      "span": 0.283671,
      "center": 0.358136,
      "box": [
        352,
        246,
        1757,
        1173
      ],
      "maskCoverage": 0.2626,
      "sky": 384
    },
    "plate": {
      "model": "LCM DreamShaper v7 INT8",
      "device": "OpenVINO Runtime CPU",
      "width": 384,
      "steps": 4,
      "seed": 907,
      "guidance": 8,
      "prompt": "photo, soft focus citrus grove, dreamy green leaves along the edges, warm morning sunshine, outdoor garden, circular shimmering golden light bokeh, bright and airy, botanical background, shallow depth of field, lush pastel greens, backlit",
      "compileSeconds": 11.6499,
      "inferenceSeconds": 8.3447
    },
    "warning": "六张图沿用同一实拍视角。请复核边缘、颜色和商品文字。"
  },
  "voice": {
    "start": "2026-12-30T04:19:25.637+00:00",
    "model": "Kokoro-82M v1.0 ONNX INT8",
    "voice": "zf_xiaoxiao",
    "engine": "ONNX Runtime 1.20.1",
    "device": "CPU",
    "threads": 6,
    "frontend": "Misaki zh + jieba + pypinyin",
    "speed": 0.93,
    "parts": [
      {
        "start": "2026-12-30T04:19:30.329+00:00",
        "end": "2026-12-30T04:19:36.283+00:00",
        "elapsedS": 5.9549,
        "text": "阳光透过窗户洒在桌面上。",
        "phonemes": "ja↗ŋkwa→ŋ tʰou↘kwo↘ ꭧʰwa→ŋxu↘ sa↓ ʦai↘ ꭧwo→mjɛ↘nʂa↘ŋ."
      },
      {
        "start": "2026-12-30T04:19:36.394+00:00",
        "end": "2026-12-30T04:19:41.286+00:00",
        "elapsedS": 4.892,
        "text": "我轻轻咬了一口蜜橘。",
        "phonemes": "wo↓ ʨʰi→ŋʨʰi→ŋ jau↓lɤi↘kʰou↓ mi↘ʨy↗."
      },
      {
        "start": "2026-12-30T04:19:41.374+00:00",
        "end": "2026-12-30T04:19:47.021+00:00",
        "elapsedS": 5.6482,
        "text": "清新的蜜橘香，自然的味道。",
        "phonemes": "ʨʰi→ŋɕi→n tɤ mi↘ʨy↗ ɕja→ŋ, ʦɨ↘ɻa↗n tɤ wei↘tau↘."
      }
    ],
    "segments": [
      {
        "text": "阳光透过窗户洒在桌面上。",
        "start": 0.36,
        "end": 3.2283,
        "rawS": 3.725,
        "mixS": 0.1103,
        "tempo": 0.91
      },
      {
        "text": "我轻轻咬了一口蜜橘。",
        "start": 5.36,
        "end": 7.3888,
        "rawS": 2.95,
        "mixS": 0.088,
        "tempo": 0.91
      },
      {
        "text": "清新的蜜橘香，自然的味道。",
        "start": 10.36,
        "end": 12.9561,
        "rawS": 3.45,
        "mixS": 0.0868,
        "tempo": 0.91
      }
    ],
    "phonemeS": 0.7903,
    "loadS": 1.2956,
    "sampleRateHz": 48000,
    "channels": 1,
    "seconds": 15,
    "sampleCount": 720000,
    "synthesisS": 16.4951,
    "mixS": 0.2851,
    "end": "2026-12-30T04:19:47.116+00:00",
    "elapsedS": 21.4807
  },
  "video": {
    "model": "Depth Anything V2 Small INT8 + U²-NetP",
    "engine": "C++ OpenMP + FFmpeg",
    "device": "CPU",
    "method": "复用实拍分割与深度图，用程序化布景、视差和光影制作三镜头，未调用视频扩散模型。",
    "start": "2026-12-30T04:19:47.857+00:00",
    "end": "2026-12-30T04:20:17.366+00:00",
    "seconds": 29.511,
    "steps": [
      {
        "name": "标题与旁白时间轴",
        "start": "2026-12-30T04:19:47.857+00:00",
        "end": "2026-12-30T04:19:47.858+00:00",
        "seconds": 0.0014
      },
      {
        "name": "自然天光 · 渲染 120 帧",
        "start": "2026-12-30T04:19:47.866+00:00",
        "end": "2026-12-30T04:19:58.164+00:00",
        "seconds": 10.2995
      },
      {
        "name": "近看纹理 · 渲染 120 帧",
        "start": "2026-12-30T04:19:58.164+00:00",
        "end": "2026-12-30T04:20:06.896+00:00",
        "seconds": 8.732
      },
      {
        "name": "青影展台 · 渲染 120 帧",
        "start": "2026-12-30T04:20:06.896+00:00",
        "end": "2026-12-30T04:20:16.453+00:00",
        "seconds": 9.5565
      },
      {
        "name": "封装与编码收尾",
        "start": "2026-12-30T04:20:16.453+00:00",
        "end": "2026-12-30T04:20:16.743+00:00",
        "seconds": 0.2893
      },
      {
        "name": "导出预览封面",
        "start": "2026-12-30T04:20:16.743+00:00",
        "end": "2026-12-30T04:20:17.366+00:00",
        "seconds": 0.6235
      }
    ],
    "fps": 24,
    "frames": 360,
    "size": [
      1080,
      1920
    ]
  },
  "pack": {
    "files": {
      "quote.txt": "a910bcada96101999eeb936818dc89509ab3a11d18463444c0e68662145fc847",
      "copy.txt": "6b6b1b73e1f8a56a403b8132036a715f3908f9c2eaa9b01d1944f62444f55d34",
      "photos/01.jpg": "406f5b85cda9f57fcb4b3e9f35745f54e63d13109e1cd5e6dc5f0f54d8a5ec36",
      "photos/02.jpg": "702419c46558031267f7934bb9a7a5e5ec6838ad8490a0869072ca3903f3fc08",
      "photos/03.jpg": "d79fc58e74b94431c628d8c109b8695709b1848762849b2df8d650d18d557295",
      "photos/04.jpg": "3df97b3826d1d4c66e1e30dc105d66143f1a720d0d4e20f321a8c9ee9d990c0a",
      "photos/05.jpg": "a73948bbdae32fa502b44a2161a60f8d284671f1e7248529e1626ed2e7daf460",
      "photos/06.jpg": "0182e3f1291ce3ac384dda3964a7f8651186fa6128fd381627e025c4b58b814a",
      "video.mp4": "2cffba072e3debbb6b5def45be1f9431846de4efc31fdbd632753239d8679668",
      "voice.wav": "f998f0218e87e397676ebafc9a9f2e98d076c1ccfef74905a7be23d88e521e1c",
      "captions.srt": "8a750573da27378e5b2813dcd31482a337ed4e0663efec47ca89c52c6d9f4ea3"
    },
    "sha256": "877720095fa6903e1721648e6a2ea690416490370b1c00754e76f9d3efdbfd6d",
    "qualitySeconds": 2.8201,
    "zipSeconds": 0.4893,
    "bytes": 7455107
  },
  "end": "2026-12-30T04:20:20.744+00:00",
  "cost": {
    "inputs": {
      "price": 399,
      "minutes": 35,
      "hourly": 60,
      "fee": 10,
      "watts": 300,
      "tariff": 0.6,
      "capital": 6000,
      "orders": 300,
      "other": 15
    },
    "breakdown": {
      "labor": 35.0,
      "depreciation": 20.0,
      "platform": 39.9,
      "electricity": 0.005671099999999998,
      "other": 15,
      "api": 0
    },
    "total": 109.9057,
    "net": 289.0943
  }
};
