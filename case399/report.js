const cupRun = {
  "brief": "咖啡店要上新一款钴蓝釉陶杯，请做一份商品文案、6张方形场景图和一条15秒竖屏短片，含普通话配音，预算399元，含1次修改，3个工作日交付，参考图和音色可用于这次样片。",
  "quote": {
    "inputs": {
      "price": 399,
      "work": 90,
      "redo": 25,
      "rounds": 1,
      "other": 15,
      "days": 3,
      "fee": 10,
      "margin": 25,
      "control": 0
    },
    "assumptions": {
      "hours": 8,
      "load": 75,
      "yield": 50,
      "operator": 6,
      "tariff": 0.6,
      "wage": 60,
      "goal": 300,
      "review": 15,
      "extra": 0
    },
    "capital": [
      10100,
      11600
    ],
    "minutes": 130,
    "electric": 0.05188082400648823,
    "labor": 130,
    "platform": 39.9,
    "cost": [
      178.71854749067316,
      183.71854749067316
    ],
    "floor": 205,
    "target": 283,
    "price": 399,
    "net": [
      175.38145250932686,
      180.38145250932686
    ],
    "days": 3
  },
  "tasks": [
    {
      "id": "OPC-399-CUP-script",
      "stage": "文案与分镜",
      "tool": "本地语言模型",
      "deliverable": "1 份文案和口播稿",
      "dependsOn": [],
      "check": "人工核对商品参数与卖点。"
    },
    {
      "id": "OPC-399-CUP-photo",
      "stage": "商品图",
      "tool": "ImageGen",
      "deliverable": "6 张场景图",
      "dependsOn": [
        "OPC-399-CUP-script"
      ],
      "check": "对照授权实拍检查形状、颜色和商标。"
    },
    {
      "id": "OPC-399-CUP-select",
      "stage": "选图",
      "tool": "人工复核",
      "deliverable": "确认镜头参考图",
      "dependsOn": [
        "OPC-399-CUP-photo"
      ],
      "check": "选图通过后再投视频。"
    },
    {
      "id": "OPC-399-CUP-shot-1",
      "stage": "竖屏镜头",
      "tool": "本机三维渲染",
      "deliverable": "生成 5 秒，剪入 5 秒",
      "dependsOn": [
        "OPC-399-CUP-select"
      ],
      "check": "检查首尾衔接和变形。"
    },
    {
      "id": "OPC-399-CUP-shot-2",
      "stage": "竖屏镜头",
      "tool": "本机三维渲染",
      "deliverable": "生成 5 秒，剪入 5 秒",
      "dependsOn": [
        "OPC-399-CUP-select"
      ],
      "check": "检查首尾衔接和变形。"
    },
    {
      "id": "OPC-399-CUP-shot-3",
      "stage": "竖屏镜头",
      "tool": "本机三维渲染",
      "deliverable": "生成 5 秒，剪入 5 秒",
      "dependsOn": [
        "OPC-399-CUP-select"
      ],
      "check": "检查首尾衔接和变形。"
    },
    {
      "id": "OPC-399-CUP-voice",
      "stage": "配音",
      "tool": "本地语音模型",
      "deliverable": "15 秒配音",
      "dependsOn": [
        "OPC-399-CUP-script"
      ],
      "check": "只用已授权音色，复听读音和节奏。"
    },
    {
      "id": "OPC-399-CUP-edit",
      "stage": "合成",
      "tool": "FFmpeg",
      "deliverable": "15 秒 9∶16 竖片",
      "dependsOn": [
        "OPC-399-CUP-shot-1",
        "OPC-399-CUP-shot-2",
        "OPC-399-CUP-shot-3",
        "OPC-399-CUP-voice"
      ],
      "check": "核对画幅、音视频轨道、时长和同步。"
    },
    {
      "id": "OPC-399-CUP-review",
      "stage": "交付前终审",
      "tool": "人工复核",
      "deliverable": "按约定清点图文和成片",
      "dependsOn": [
        "OPC-399-CUP-edit",
        "OPC-399-CUP-photo"
      ],
      "check": "终审通过后另行交付，不自动发送。"
    }
  ],
  "first": "2026-12-30T02:35:20.941Z",
  "last": "2026-12-30T02:46:08.082+00:00",
  "elapsed": 647.141,
  "intake": [
    {
      "label": "客户需求拆解",
      "start": "2026-12-30T02:35:20.950Z",
      "end": "2026-12-30T02:35:20.953Z",
      "ms": 3.188
    },
    {
      "label": "核算报价",
      "start": "2026-12-30T02:35:20.953Z",
      "end": "2026-12-30T02:35:20.979Z",
      "ms": 25.865
    },
    {
      "label": "样片派工",
      "start": "2026-12-30T02:35:20.979Z",
      "end": "2026-12-30T02:35:20.979Z",
      "ms": 0.436
    }
  ],
  "dispatchSeconds": 0.041003,
  "aiSeconds": 8.333,
  "inference": [
    {
      "id": "engineImport",
      "start": "2026-12-30T02:39:51.027Z",
      "ms": 774.12,
      "end": "2026-12-30T02:39:51.802Z"
    },
    {
      "id": "llamaInit",
      "start": "2026-12-30T02:39:51.804Z",
      "ms": 39.76,
      "end": "2026-12-30T02:39:51.844Z"
    },
    {
      "id": "modelLoad",
      "start": "2026-12-30T02:39:51.844Z",
      "ms": 1086.02,
      "end": "2026-12-30T02:39:52.930Z"
    },
    {
      "id": "extract",
      "start": "2026-12-30T02:39:52.931Z",
      "system": "你是中文订单信息提取员。",
      "instruction": "只抄原文里的连续短语，不要改字。数字必须带单位。依次提取 product 商品名，variants 几款，images 几张，duration 几秒，orientation 横屏或竖屏，voice 语言加配音，budget 几元，revisions 几次修改，deadline 交期。只返回 JSON。\n订单原文：咖啡店要上新1款钴蓝釉陶杯，请做一份商品文案、6张方形场景图和一条15秒竖屏短片，含普通话配音，预算399元，含1次修改，3个工作日交付，参考图和音色可用于这次样片。",
      "fields": [
        "product",
        "variants",
        "images",
        "duration",
        "orientation",
        "voice",
        "budget",
        "revisions",
        "deadline"
      ],
      "temperature": 0,
      "seed": 1,
      "raw": "{\n    \"product\": \"钴蓝釉陶杯\",\n    \"variants\": \"1款\",\n    \"images\": \"6张\",\n    \"duration\": \"15秒\",\n    \"orientation\": \"竖屏\",\n    \"voice\": \"普通话\",\n    \"budget\": \"399元\",\n    \"revisions\": \"1次\",\n    \"deadline\": \"3个工作日\"\n}",
      "generateMs": 4012.19,
      "inputTokens": 166,
      "outputTokens": 102,
      "tokensPerSecondIncludingPrompt": 25.42,
      "ms": 4372.27,
      "end": "2026-12-30T02:39:57.304Z"
    },
    {
      "id": "verify",
      "start": "2026-12-30T02:39:57.305Z",
      "modelOnly": {
        "orderId": "CUP399",
        "mode": "local",
        "order": {
          "product": "钴蓝釉陶杯",
          "variants": 1,
          "images": 6,
          "duration": 15,
          "budget": 399,
          "revisions": 1,
          "orientation": "竖屏",
          "voice": "普通话",
          "deadline": "3个工作日"
        },
        "questions": [
          "是否需要配音？请明确语言，无配音需调整这份模板。"
        ],
        "tasks": [],
        "status": "待补充"
      },
      "repairs": {
        "voice": "含普通话配音",
        "revisions": "1次修改",
        "deadline": "3个工作日交付"
      },
      "ms": 2.4,
      "end": "2026-12-30T02:39:57.308Z"
    },
    {
      "id": "copy",
      "start": "2026-12-30T02:39:57.309Z",
      "system": "你给小咖啡店写上新文案，简洁，具体，自然，克制。",
      "instruction": "根据商品资料为『晨蓝』写一个商品标题和一段正文。资料：钴蓝釉陶杯，深蓝釉面，圆环杯把。画面有橘子、清晨的阳光、咖啡。正文只写能看到的细节和使用情境，不写价格、重量、容量、工艺、产地、功效。20至60字。JSON 字段 title、body。",
      "fields": [
        "title",
        "body"
      ],
      "temperature": 0.7,
      "seed": 399,
      "raw": "{\n    \"title\": \"晨蓝陶杯\",\n    \"body\": \"钴蓝釉面，圆环杯把，画面有橘子与清晨阳光，一杯咖啡的温暖。\"\n}",
      "generateMs": 1936.48,
      "inputTokens": 121,
      "outputTokens": 49,
      "tokensPerSecondIncludingPrompt": 25.3,
      "ms": 2046.07,
      "end": "2026-12-30T02:39:59.355Z"
    }
  ],
  "copy": {
    "original": {
      "title": "晨蓝陶杯",
      "body": "钴蓝釉面，圆环杯把，画面有橘子与清晨阳光，一杯咖啡的温暖。"
    },
    "final": {
      "brand": "晨蓝陶杯",
      "tagline": "把清晨，握在手里。",
      "headline": "钴蓝釉陶杯上新｜给第一杯咖啡留点时间",
      "story": "揭开窗帘，光先落在圆圆的杯耳上。再倒一杯咖啡，看琥珀色的油脂沿着钴蓝的杯沿晃了晃。剥一颗橘子，翻两页书。今天的第一杯，慢慢喝。",
      "cta": "晨蓝陶杯，新品到店。",
      "captions": [
        "清晨的第一束光，落进一抹蓝。",
        "圆圆的杯耳，映着咖啡的暖。",
        "晨蓝陶杯，陪你慢慢醒来。"
      ],
      "shots": [
        "晨光沿橙色台面掠过，呈现杯身、杯耳和圈足。",
        "镜头靠近咖啡油脂，顺杯沿移到圆形把手。",
        "退回完整杯身，留出品牌名与结尾停顿。"
      ]
    },
    "note": "本地千问生成初稿，Codex 终审改写。口播、脚本及分镜为本次创作，无容量、工艺和产地承诺。"
  },
  "photos": [
    {
      "id": 1,
      "title": "天光",
      "start": "2026-12-30T02:35:44Z",
      "end": "2026-12-30T02:37:24Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. Straight-on hero photograph. A single cup on a warm matte light-peach plaster plinth with a curved edge, against a vivid tangerine flat studio wall traversed by broad morning window shadows. The cup is in the lower middle, handle on the right. Cup plus handle occupies about 67 percent of the frame width, with generous clear space above. A dark, short realistic contact shadow, a glossy glint on the rim."
    },
    {
      "id": 2,
      "title": "杯耳",
      "start": "2026-12-30T02:35:44Z",
      "end": "2026-12-30T02:36:30Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. A sensuous extreme macro close-up of the right hand side of the same cup on the left of the frame, emphasizing its glossy cobalt ceramic donut ring handle, a fully visible circular hole, delicate glaze speckles, sharp warm sun reflection and dark glossy liquid coffee with amber crema just peeking near the rim. Crop part of the cup intentionally. Very shallow depth of field, buttery pale apricot background, a tight editorial still life of glaze and light."
    },
    {
      "id": 3,
      "title": "橘子早餐",
      "start": "2026-12-30T02:35:44Z",
      "end": "2026-12-30T02:38:02Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. Three-quarter view from slightly above. The same complete cup filled with crema coffee on ivory linen cloth with rich soft folds, and one small mandarin orange with a fresh attached leaf plus two loose orange segments down in the bottom LEFT, smaller than the cup. A quiet urban café breakfast ritual. Morning golden sunshine. Cup at center right, handle right, occupying about 62 percent of frame width."
    },
    {
      "id": 4,
      "title": "俯看咖啡",
      "start": "2026-12-30T02:36:31Z",
      "end": "2026-12-30T02:37:14Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. A perfectly overhead flatlay shot, looking vertically down. The single cup with a circular rim and almost circular ring handle pointing right is filled with caramel espresso crema, a few tiny bubbles and distinct delicate cloudy swirls in the coffee. A slender brushed steel teaspoon sits diagonally to the lower left without touching the mug. Cool ivory terrazzo tabletop, blue shadows, one strong shaft of amber morning light. Clean geometric composition and strong silhouettes."
    },
    {
      "id": 5,
      "title": "书页之间",
      "start": "2026-12-30T02:37:24Z",
      "end": "2026-12-30T02:38:12Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. Warm editorial lifestyle photograph, a close-up of the same full cup with the handle to the right sitting in sharp focus on a walnut café table, an open paperback with completely blank ivory pages is visible at the bottom left, cropped. Behind it a softly blurred sunlit cafe window with green olive leaves in airy bokeh. Morning sun. A cinematic feeling of a pause to read. No writing, no people. Cup occupies 60 percent of width."
    },
    {
      "id": 6,
      "title": "蓝调",
      "start": "2026-12-30T02:37:25Z",
      "end": "2026-12-30T02:38:49Z",
      "prompt": "Create ONE square 1:1 high end, photoreal commercial product photograph of a single ceramic espresso cup. The attached three-panel photo is ONLY the reference for the exact product shape and finish. Do not replicate the collage. Match the same short, squat rounded-corner cobalt blue cup, tiny raised foot ring, thick perfectly circular torus handle with a round hole high on the right side, straight upper sides gently rounding toward base, glossy deep ultramarine blue speckled glaze inside and outside. Luminous, tasteful, art-directed food photography, accurate physically plausible reflections, real-world shadows. No logo, no words, no graphics, no borders, no split screen, no duplicate cups, no humans. Show only a single photograph, square 1024x1024. Luxury studio still life for the closing frame. One complete cup, handle on the right, on a pale sand-coloured horizontal oval stone dais against a solid matte deep Prussian blue velvet-toned background with a broad soft pool of light, a vertical single thin orange reflection on the left side of the body. Edge lighting outlines the blue silhouette. Small defined contact shadow. 85mm frontal, low camera barely above the rim, centered, cup full form and small foot visible, occupying 68 percent of image width. Minimal, refined and memorable."
    }
  ],
  "photoSeconds": 185.0,
  "conversionSeconds": 2.7462574,
  "voice": {
    "start": "2026-12-30T02:43:50.659Z",
    "device": "CPU",
    "threads": 6,
    "voice": "zf_xiaoxiao",
    "speed": 0.93,
    "model": "Kokoro-82M-v1.0-ONNX / model_quantized.onnx",
    "engine": "ONNX Runtime 1.20.1",
    "license": "Apache-2.0 (model)",
    "source": "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX",
    "download": "https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/",
    "filesSha256": {
      "onnx/model_quantized.onnx": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
      "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
      "voices/zf_xiaoxiao.bin": "03adb5d5e3ddd88b047954e974e651cb0a4b524c985057e5d872e962c7be1169"
    },
    "parts": [
      {
        "start": "2026-12-30T02:43:52.072Z",
        "end": "2026-12-30T02:43:58.252Z",
        "elapsedS": 6.1806,
        "text": "清晨的第一束光，落进一抹蓝。"
      },
      {
        "start": "2026-12-30T02:43:58.254Z",
        "end": "2026-12-30T02:44:04.014Z",
        "elapsedS": 5.7602,
        "text": "圆圆的杯耳，映着咖啡的暖。"
      },
      {
        "start": "2026-12-30T02:44:04.016Z",
        "end": "2026-12-30T02:44:09.439Z",
        "elapsedS": 5.4235,
        "text": "晨蓝陶杯，陪你慢慢醒来。"
      }
    ],
    "phonemes": [
      "ʨʰi→ŋꭧʰə↗n tɤ ti↘i→ ʂu↘ kwa→ŋ, lwo↘ʨi↘n i↘mwo↓ la↗n.",
      "ɥɛ↗nɥɛ↗n tɤ pei→ɚ↓, i↘ŋꭧɤ kʰa→fei→ tɤ nwa↓n.",
      "ꭧʰə↗nla↗n tʰau↗pei→, pʰei↗ni↓ ma↘nma↘n ɕi↓ŋlai↗."
    ],
    "usage": "本机推理，使用模型内置普通话音色。逐句标音后生成，第二句去掉开头轻微多余擦音，FFmpeg 保持音高减速。",
    "tempo": 0.9,
    "trimSecondLineAtS": 0.47,
    "loadS": 1.4118,
    "synthesisS": 17.3643,
    "segments": [
      {
        "text": "清晨的第一束光，落进一抹蓝。",
        "start": 0.45,
        "end": 3.293,
        "rawS": 4.0297,
        "startSample": 21600,
        "endSample": 158064
      },
      {
        "text": "圆圆的杯耳，映着咖啡的暖。",
        "start": 5.25,
        "end": 7.6928,
        "rawS": 3.2851,
        "startSample": 252000,
        "endSample": 369252
      },
      {
        "text": "晨蓝陶杯，陪你慢慢醒来。",
        "start": 10.3,
        "end": 12.777,
        "rawS": 3.6685,
        "startSample": 494400,
        "endSample": 613294
      }
    ],
    "output": "voice.wav",
    "sampleRateHz": 48000,
    "channels": 1,
    "seconds": 15,
    "sampleCount": 720000,
    "bytes": 1440044,
    "peakDbFS": -1.94,
    "mixS": 0.2983,
    "end": "2026-12-30T02:44:09.738Z",
    "elapsedS": 19.0797
  },
  "take": 20.5227,
  "music": {
    "source": "Sound · 原创器乐",
    "start": "2026-12-30T02:37:14Z",
    "end": "2026-12-30T02:37:24Z",
    "seconds": 15,
    "description": "毛毡钢琴、轻拨低音提琴和刷奏，前两段留出口播空间，最后两秒自然收束。",
    "sampleRateHz": 48000,
    "channels": 2
  },
  "film": {
    "start": "2026-12-30T02:38:13.062+00:00",
    "end": "2026-12-30T02:39:31.535+00:00",
    "seconds": 78.4756,
    "renderStart": "2026-12-30T02:38:14.650+00:00",
    "renderSeconds": 76.8872,
    "engine": "C++17 + OpenMP · CPU SDF + FFmpeg libx264",
    "size": [
      1080,
      1920
    ],
    "fps": 24,
    "frames": 360,
    "samplesPerPixel": 4,
    "threads": 24,
    "steps": [
      {
        "name": "compile",
        "start": "2026-12-30T02:38:13.063+00:00",
        "end": "2026-12-30T02:38:14.650+00:00",
        "seconds": 1.5874
      },
      {
        "name": "reveal",
        "start": "2026-12-30T02:38:14.662+00:00",
        "end": "2026-12-30T02:38:33.445+00:00",
        "seconds": 18.7825
      },
      {
        "name": "macro",
        "start": "2026-12-30T02:38:33.445+00:00",
        "end": "2026-12-30T02:39:11.143+00:00",
        "seconds": 37.6995
      },
      {
        "name": "hero",
        "start": "2026-12-30T02:39:11.143+00:00",
        "end": "2026-12-30T02:39:31.311+00:00",
        "seconds": 20.1685
      },
      {
        "name": "encode_flush",
        "start": "2026-12-30T02:39:31.311+00:00",
        "end": "2026-12-30T02:39:31.534+00:00",
        "seconds": 0.2233
      }
    ],
    "bytes": 34426672
  },
  "post": {
    "start": "2026-12-30T02:45:16.821+00:00",
    "end": "2026-12-30T02:45:33.524+00:00",
    "steps": [
      {
        "name": "copy",
        "start": "2026-12-30T02:45:16.821+00:00",
        "end": "2026-12-30T02:45:16.823+00:00",
        "seconds": 0.0009
      },
      {
        "name": "captions",
        "start": "2026-12-30T02:45:16.823+00:00",
        "end": "2026-12-30T02:45:16.824+00:00",
        "seconds": 0.0007
      },
      {
        "name": "mix_encode",
        "start": "2026-12-30T02:45:16.824+00:00",
        "end": "2026-12-30T02:45:28.702+00:00",
        "seconds": 11.8789
      },
      {
        "name": "preview",
        "start": "2026-12-30T02:45:28.702+00:00",
        "end": "2026-12-30T02:45:33.523+00:00",
        "seconds": 4.8221
      }
    ]
  },
  "qa": {
    "start": "2026-12-30T02:46:03.110+00:00",
    "end": "2026-12-30T02:46:07.193+00:00",
    "seconds": 4.0839,
    "media": {
      "photos/01.jpg": "JPEG · 1024 × 1024",
      "photos/02.jpg": "JPEG · 1024 × 1024",
      "photos/03.jpg": "JPEG · 1024 × 1024",
      "photos/04.jpg": "JPEG · 1024 × 1024",
      "photos/05.jpg": "JPEG · 1024 × 1024",
      "photos/06.jpg": "JPEG · 1024 × 1024",
      "voice.wav": "WAV · 48 kHz · 15 s",
      "morning-blue.mp4": "规格通过 · 1080×1920 · 9:16 · 15 秒 · H.264 + AAC"
    },
    "streams": [
      {
        "codec_name": "h264",
        "codec_type": "video",
        "width": 1080,
        "height": 1920,
        "r_frame_rate": "24/1",
        "duration": "15.000000",
        "nb_frames": "360"
      },
      {
        "codec_name": "aac",
        "codec_type": "audio",
        "sample_rate": "48000",
        "channels": 2,
        "r_frame_rate": "0/0",
        "duration": "15.000000",
        "nb_frames": "706"
      }
    ],
    "captions": 3,
    "decode": "PASS"
  },
  "zip": {
    "start": "2026-12-30T02:46:07.194+00:00",
    "end": "2026-12-30T02:46:08.082+00:00",
    "seconds": 0.8882,
    "zipBytes": 15628518,
    "sha256": "02ec9f250eaaaf21d10e8f2176591f7c9dd7777b2a6b4c72017573b66a8d970a",
    "files": [
      {
        "name": "晨蓝陶杯-样片/01-商品上新报价.txt",
        "bytes": 644,
        "sha256": "fd02f17c5fec019e029d3c19cd3cddedfcea448d2bc8322849f19102c3df113d"
      },
      {
        "name": "晨蓝陶杯-样片/02-晨蓝陶杯文案与分镜.txt",
        "bytes": 780,
        "sha256": "4c5bb3d524036da2fba09132b9c3f5f58ac98687d25a88e7d3c79103d9fe7bb0"
      },
      {
        "name": "晨蓝陶杯-样片/04-晨蓝陶杯-竖屏.mp4",
        "bytes": 12954563,
        "sha256": "7028fe79c2891d0362ac77e2660541508f362ae2b9ebb237803e103cc0eade27"
      },
      {
        "name": "晨蓝陶杯-样片/05-普通话配音.wav",
        "bytes": 1440044,
        "sha256": "5907badd5675cdef24377413cf9ee487afd84c5e98a0b3b47f8ab8ce7ff49133"
      },
      {
        "name": "晨蓝陶杯-样片/06-普通话字幕.srt",
        "bytes": 229,
        "sha256": "fde460dd85471df6ab633e6d06f658d77201107848c21b63c4dd585cc19a8f17"
      },
      {
        "name": "晨蓝陶杯-样片/07-原创配乐.mp3",
        "bytes": 361197,
        "sha256": "d44a8eea52f59af634cad939badfcb243561a6f1ccd8c3692a5350914992f5b7"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/01-天光.jpg",
        "bytes": 253536,
        "sha256": "a19e48f68df38e6dcfd0196cc09f1709b0c3bc71662e92cd3fa3ec571e5bb321"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/02-杯耳.jpg",
        "bytes": 253070,
        "sha256": "cbca968fc732e323bfdf4f0bbc526fd26cbe2aa7c2f84bc505a39a7e65e6a4d3"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/03-橘子早餐.jpg",
        "bytes": 339017,
        "sha256": "1951a1c52f091417832027754d888d2e02b57465e9f198ce522fe297dfd42930"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/04-俯看咖啡.jpg",
        "bytes": 317210,
        "sha256": "95f5502037a4d0f6de8545a1208ca0aaabe1fc92328bf4ab3f7bff81bcdc1908"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/05-书页之间.jpg",
        "bytes": 286136,
        "sha256": "dd94d797e9b5c76f2d3f426cb0b6f219ccb31fe435ba6c6db5e78f0fe9e48296"
      },
      {
        "name": "晨蓝陶杯-样片/03-场景图/06-蓝调.jpg",
        "bytes": 226659,
        "sha256": "316866ee9a76bc693fd7225ec39b71ac2f87d30b2f8df57948097482d6de3d40"
      }
    ]
  },
  "dispatchStart": "2026-12-30T02:41:59.547Z",
  "conversionStart": "2026-12-30T02:39:47.4279219Z",
  "sapi": {
    "start": "2026-12-30T02:37:26.715Z",
    "engine": "Windows System.Speech / SAPI",
    "rate": -2,
    "voice": "Microsoft Huihui Desktop",
    "device": "CPU",
    "source": "https://learn.microsoft.com/en-us/dotnet/api/system.speech.synthesis.speechsynthesizer.setoutputtowavefile",
    "usage": "本机安装的微软简体中文音色，限本案例演练。对外商用前另核相应授权。",
    "processS": 2.7763,
    "sapi": {
      "engine": "4.0.0.0",
      "end": "2026-12-30T02:37:29.2863249Z",
      "os": "10.0.26100.0",
      "parts": [
        {
          "start": "2026-12-30T02:37:29.0400599Z",
          "end": "2026-12-30T02:37:29.1696054Z",
          "index": 0
        },
        {
          "start": "2026-12-30T02:37:29.1814312Z",
          "end": "2026-12-30T02:37:29.2085534Z",
          "index": 1
        },
        {
          "start": "2026-12-30T02:37:29.2085534Z",
          "end": "2026-12-30T02:37:29.2710499Z",
          "index": 2
        }
      ],
      "start": "2026-12-30T02:37:28.7428780Z"
    },
    "synthesisS": 0.543446,
    "segments": [
      {
        "text": "清晨的第一束光，落进一抹蓝。",
        "start": 0.45,
        "end": 4.286,
        "rawS": 4.821,
        "startSample": 21600,
        "endSample": 205727
      },
      {
        "text": "圆圆的杯耳，映着咖啡的暖。",
        "start": 5.25,
        "end": 8.678,
        "rawS": 4.4801,
        "startSample": 252000,
        "endSample": 416544
      },
      {
        "text": "晨蓝陶杯，陪你慢慢醒来。",
        "start": 10.3,
        "end": 13.8886,
        "rawS": 4.5835,
        "startSample": 494400,
        "endSample": 666654
      }
    ],
    "output": "voice-local.wav",
    "sampleRateHz": 48000,
    "channels": 1,
    "seconds": 15,
    "sampleCount": 720000,
    "bytes": 1440044,
    "peakDbFS": -1.94,
    "mixS": 0.0493,
    "end": "2026-12-30T02:37:29.541Z",
    "elapsedS": 2.8263
  },
  "takeStart": "2026-12-30T02:41:36.717Z",
  "weights": {
    "id": "model-source-2",
    "start": "2026-12-30T02:36:39.601Z",
    "end": "2026-12-30T02:39:47.611Z",
    "ms": 188010,
    "status": "ok",
    "note": "ModelScope 官方文件，分段下载、组装成功，SHA256 与 Hugging Face 官方记录相符。"
  },
  "voiceSetup": {
    "start": "2026-12-30T02:38:37.918565Z",
    "end": "2026-12-30T02:39:26.756618Z",
    "elapsedS": 48.838053,
    "source": "https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/",
    "modelSha256": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
    "modelBytes": 92361116,
    "description": "含模型权重、分词表、配置和四个中文音色的下载与权重核对，脱机合成耗时另计。",
    "attempts": [
      {
        "source": "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2",
        "result": "请求超时，未使用此模型包",
        "elapsedS": 180.054,
        "receivedBytes": 14778368
      }
    ]
  }
};
