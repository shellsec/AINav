window.citrusRun = {
  "brief": "水果店上新一款蜜橘，请写一份清新的商品文案，做6张方形场景图和15秒竖屏短片，含普通话配音，预算399元，含1轮修改，3个工作日交付。",
  "route": "n8n",
  "mode": "local",
  "start": "2026-12-30T03:43:54.127+00:00",
  "steps": [
    {
      "name": "plan",
      "start": "2026-12-30T03:43:54.531+00:00",
      "end": "2026-12-30T03:44:03.134+00:00",
      "seconds": 8.61
    },
    {
      "name": "visual",
      "start": "2026-12-30T03:44:03.150+00:00",
      "end": "2026-12-30T03:44:35.477+00:00",
      "seconds": 32.328
    },
    {
      "name": "voice",
      "start": "2026-12-30T03:44:35.496+00:00",
      "end": "2026-12-30T03:44:59.109+00:00",
      "seconds": 23.609
    },
    {
      "name": "video",
      "start": "2026-12-30T03:44:59.125+00:00",
      "end": "2026-12-30T03:45:29.881+00:00",
      "seconds": 30.766
    },
    {
      "name": "pack",
      "start": "2026-12-30T03:45:29.893+00:00",
      "end": "2026-12-30T03:45:33.183+00:00",
      "seconds": 3.297
    }
  ],
  "status": "done",
  "active": null,
  "inputSha256": "cf065490b9bf544e0c8a05e51bd7f09ba21ea91fea302952f27837d5db5e6418",
  "inputSeconds": 0.344,
  "activeAt": "2026-12-30T03:45:29.893+00:00",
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
        "start": "2026-12-30T03:43:54.663Z",
        "end": "2026-12-30T03:43:55.518Z",
        "elapsedS": 0.8559
      },
      {
        "name": "初始化 CPU",
        "start": "2026-12-30T03:43:55.519Z",
        "end": "2026-12-30T03:43:55.560Z",
        "elapsedS": 0.0411
      },
      {
        "name": "加载千问",
        "start": "2026-12-30T03:43:55.560Z",
        "end": "2026-12-30T03:43:56.628Z",
        "elapsedS": 1.0679
      },
      {
        "name": "提取需求",
        "start": "2026-12-30T03:43:56.628Z",
        "inputTokens": 133,
        "outputTokens": 26,
        "generateS": 1.6591,
        "tokensPerSecond": 15.67,
        "end": "2026-12-30T03:43:58.685Z",
        "elapsedS": 2.0569
      },
      {
        "name": "撰写文案与口播",
        "start": "2026-12-30T03:43:58.688Z",
        "inputTokens": 162,
        "outputTokens": 118,
        "generateS": 4.061,
        "tokensPerSecond": 29.06,
        "end": "2026-12-30T03:44:02.894Z",
        "elapsedS": 4.2063
      }
    ],
    "tokensPerSecond": 25.17,
    "start": "2026-12-30T03:43:54.659Z",
    "end": "2026-12-30T03:44:03.082Z",
    "elapsedS": 8.4234,
    "api": {
      "cny": 0
    }
  },
  "seconds": 99.063,
  "visual": {
    "model": "U²-NetP + Depth Anything V2 Small + LCM DreamShaper v7 INT8",
    "engine": "ONNX Runtime CPU + C++ OpenMP + OpenVINO",
    "device": "CPU",
    "method": "实拍分割、相对深度、三维布景、接触阴影，第 5 张使用本地扩散背景",
    "start": "2026-12-30T03:44:03.606+00:00",
    "end": "2026-12-30T03:44:35.420+00:00",
    "seconds": 31.8153,
    "shots": [
      {
        "id": 1,
        "title": "青影展台",
        "path": "photos/01.jpg",
        "seconds": 0.7433
      },
      {
        "id": 2,
        "title": "近看纹理",
        "path": "photos/02.jpg",
        "seconds": 0.7195
      },
      {
        "id": 3,
        "title": "窗边午后",
        "path": "photos/03.jpg",
        "seconds": 0.6855
      },
      {
        "id": 4,
        "title": "暖调几何",
        "path": "photos/04.jpg",
        "seconds": 0.292
      },
      {
        "id": 5,
        "title": "自然天光",
        "path": "photos/05.jpg",
        "seconds": 0.3144
      },
      {
        "id": 6,
        "title": "微距细节",
        "path": "photos/06.jpg",
        "seconds": 0.3218
      }
    ],
    "steps": [
      {
        "name": "U²-NetP · 轮廓提取",
        "start": "2026-12-30T03:44:03.637+00:00",
        "end": "2026-12-30T03:44:04.630+00:00",
        "seconds": 0.9931
      },
      {
        "name": "Depth Anything V2 Small · 相对深度",
        "start": "2026-12-30T03:44:04.630+00:00",
        "end": "2026-12-30T03:44:06.495+00:00",
        "seconds": 1.8649
      },
      {
        "name": "生成场景底图",
        "start": "2026-12-30T03:44:07.122+00:00",
        "end": "2026-12-30T03:44:30.449+00:00",
        "seconds": 23.3277
      },
      {
        "name": "编译本机渲染器",
        "start": "2026-12-30T03:44:30.450+00:00",
        "end": "2026-12-30T03:44:32.342+00:00",
        "seconds": 1.8924
      },
      {
        "name": "青影展台",
        "start": "2026-12-30T03:44:32.342+00:00",
        "end": "2026-12-30T03:44:33.085+00:00",
        "seconds": 0.7433
      },
      {
        "name": "近看纹理",
        "start": "2026-12-30T03:44:33.085+00:00",
        "end": "2026-12-30T03:44:33.805+00:00",
        "seconds": 0.7195
      },
      {
        "name": "窗边午后",
        "start": "2026-12-30T03:44:33.805+00:00",
        "end": "2026-12-30T03:44:34.491+00:00",
        "seconds": 0.6855
      },
      {
        "name": "暖调几何",
        "start": "2026-12-30T03:44:34.491+00:00",
        "end": "2026-12-30T03:44:34.783+00:00",
        "seconds": 0.292
      },
      {
        "name": "自然天光",
        "start": "2026-12-30T03:44:34.783+00:00",
        "end": "2026-12-30T03:44:35.097+00:00",
        "seconds": 0.3144
      },
      {
        "name": "微距细节",
        "start": "2026-12-30T03:44:35.097+00:00",
        "end": "2026-12-30T03:44:35.420+00:00",
        "seconds": 0.3218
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
      "compileSeconds": 14.3577,
      "inferenceSeconds": 8.4349
    },
    "warning": "六张图沿用同一实拍视角。请复核边缘、颜色和商品文字。"
  },
  "voice": {
    "start": "2026-12-30T03:44:35.660+00:00",
    "model": "Kokoro-82M v1.0 ONNX INT8",
    "voice": "zf_xiaoxiao",
    "engine": "ONNX Runtime 1.20.1",
    "device": "CPU",
    "threads": 6,
    "frontend": "Misaki zh + jieba + pypinyin",
    "speed": 0.93,
    "parts": [
      {
        "start": "2026-12-30T03:44:40.914+00:00",
        "end": "2026-12-30T03:44:47.506+00:00",
        "elapsedS": 6.593,
        "text": "阳光透过窗户洒在桌面上。",
        "phonemes": "ja↗ŋkwa→ŋ tʰou↘kwo↘ ꭧʰwa→ŋxu↘ sa↓ ʦai↘ ꭧwo→mjɛ↘nʂa↘ŋ."
      },
      {
        "start": "2026-12-30T03:44:47.585+00:00",
        "end": "2026-12-30T03:44:52.741+00:00",
        "elapsedS": 5.1562,
        "text": "我轻轻咬了一口蜜橘。",
        "phonemes": "wo↓ ʨʰi→ŋʨʰi→ŋ jau↓lɤi↘kʰou↓ mi↘ʨy↗."
      },
      {
        "start": "2026-12-30T03:44:52.854+00:00",
        "end": "2026-12-30T03:44:58.762+00:00",
        "elapsedS": 5.9086,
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
        "mixS": 0.0781,
        "tempo": 0.91
      },
      {
        "text": "我轻轻咬了一口蜜橘。",
        "start": 5.36,
        "end": 7.3888,
        "rawS": 2.95,
        "mixS": 0.1136,
        "tempo": 0.91
      },
      {
        "text": "清新的蜜橘香，自然的味道。",
        "start": 10.36,
        "end": 12.9561,
        "rawS": 3.45,
        "mixS": 0.0958,
        "tempo": 0.91
      }
    ],
    "phonemeS": 0.8979,
    "loadS": 1.5172,
    "sampleRateHz": 48000,
    "channels": 1,
    "seconds": 15,
    "sampleCount": 720000,
    "synthesisS": 17.6578,
    "mixS": 0.2875,
    "end": "2026-12-30T03:44:58.864+00:00",
    "elapsedS": 23.2044
  },
  "video": {
    "model": "Depth Anything V2 Small INT8 + U²-NetP",
    "engine": "C++ OpenMP + FFmpeg",
    "device": "CPU",
    "method": "复用实拍分割与深度图，用程序化布景、视差和光影制作三镜头，未调用视频扩散模型。",
    "start": "2026-12-30T03:44:59.649+00:00",
    "end": "2026-12-30T03:45:29.825+00:00",
    "seconds": 30.1777,
    "steps": [
      {
        "name": "标题与旁白时间轴",
        "start": "2026-12-30T03:44:59.649+00:00",
        "end": "2026-12-30T03:44:59.651+00:00",
        "seconds": 0.0015
      },
      {
        "name": "自然天光 · 渲染 120 帧",
        "start": "2026-12-30T03:44:59.658+00:00",
        "end": "2026-12-30T03:45:10.513+00:00",
        "seconds": 10.8552
      },
      {
        "name": "近看纹理 · 渲染 120 帧",
        "start": "2026-12-30T03:45:10.513+00:00",
        "end": "2026-12-30T03:45:19.269+00:00",
        "seconds": 8.7563
      },
      {
        "name": "青影展台 · 渲染 120 帧",
        "start": "2026-12-30T03:45:19.269+00:00",
        "end": "2026-12-30T03:45:29.032+00:00",
        "seconds": 9.7634
      },
      {
        "name": "封装与编码收尾",
        "start": "2026-12-30T03:45:29.032+00:00",
        "end": "2026-12-30T03:45:29.310+00:00",
        "seconds": 0.2779
      },
      {
        "name": "导出预览封面",
        "start": "2026-12-30T03:45:29.310+00:00",
        "end": "2026-12-30T03:45:29.825+00:00",
        "seconds": 0.5141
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
    "sha256": "6a6015e621b5effeafb98ae63ece29306bbfb63f59d83e31eb9fa92f9f11fdb2",
    "qualitySeconds": 2.7331,
    "zipSeconds": 0.5514,
    "bytes": 7455107
  },
  "end": "2026-12-30T03:45:33.183+00:00",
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
      "electricity": 0.004953149999999999,
      "other": 15,
      "api": 0
    },
    "total": 109.905,
    "net": 289.095
  }
};
