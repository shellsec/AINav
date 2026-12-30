#!/usr/bin/env node
"use strict";

const {spawnSync} = require("node:child_process");
const {realpathSync, statSync} = require("node:fs");
const path = require("node:path");

const usage = "用法  node check-delivery.cjs \"成片.mp4\" [--seconds 30]";
const tolerance = 0.25;
const reminder = "还需人工播放全片，检查商品是否变形、字幕与商标、音画同步、静音或爆音，以及素材和音色授权。";

function parseArgs(args) {
  let file, seconds;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--seconds" || arg.startsWith("--seconds=")) {
      const value = arg === "--seconds" ? args[++i] : arg.slice("--seconds=".length);
      if (seconds !== undefined || !/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(+value) || +value <= 0) {
        throw new Error("--seconds 需要一个正数，且只能指定一次。");
      }
      seconds = +value;
    } else if (arg.startsWith("-") || file !== undefined) {
      throw new Error(usage);
    } else {
      file = arg;
    }
  }
  if (!file?.trim()) throw new Error(usage);
  return {file, seconds: seconds ?? 15};
}

function localFile(file) {
  // Reject URLs and UNC shares before any filesystem access, including on Windows.
  const remote = /^[\\/]{2}/;
  const input = file.trimStart();
  if (remote.test(input) || (/^[a-z][a-z\d+.-]*:/i.test(input) && !/^[a-z]:[\\/]/i.test(input))) {
    throw new Error("仅接受本地文件，不能输入网址、协议或网络共享路径。");
  }
  const absolute = path.resolve(file);
  if (remote.test(absolute)) throw new Error("请输入本地文件路径。");
  const resolved = realpathSync(absolute);
  if (remote.test(resolved) || !statSync(resolved).isFile()) {
    throw new Error("请选择本地普通文件。");
  }
  return resolved;
}

function probe(file, run = spawnSync) {
  const result = run("ffprobe", [
    "-v", "error", "-protocol_whitelist", "file", "-of", "json",
    "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,display_aspect_ratio,duration:stream_disposition=default,attached_pic:stream_tags=rotate:stream_side_data=rotation",
    "-i", localFile(file)
  ], {encoding: "utf8", windowsHide: true, timeout: 30000});
  if (result.error?.code === "ENOENT") throw new Error("找不到 ffprobe，请将 FFmpeg 的 bin 目录加入 PATH。");
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("ffprobe 读取失败，请确认文件完整且格式可识别。");
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error("ffprobe 未返回有效的 JSON 数据。");
  }
}

function inspect(data, seconds = 15) {
  if (!Array.isArray(data?.streams)) throw new Error("ffprobe 缺少音视频流数据。");
  function primary(type) {
    const tracks = data.streams.filter(s => s.codec_type === type && !s.disposition?.attached_pic);
    return tracks.find(s => s.disposition?.default) || tracks[0];
  }
  const video = primary("video"), audio = primary("audio");
  const errors = [];
  if (!video) {
    errors.push("缺少视频流。");
  } else {
    if (video.codec_name !== "h264") errors.push("视频编码应为 H.264，实际为 " + (video.codec_name || "未知") + "。");
    if (video.width !== 1080 || video.height !== 1920) {
      errors.push("分辨率应为 1080×1920，实际为 " + video.width + "×" + video.height + "。");
    }
    const rotation = video.side_data_list?.find(item => item.rotation != null)?.rotation ?? video.tags?.rotate ?? 0;
    const dar = /^(\d+):(\d+)$/.exec(video.display_aspect_ratio);
    if (Number(rotation) % 180 !== 0 || (dar && +dar[1] && +dar[1] * 16 !== +dar[2] * 9)) {
      errors.push("请检查旋转标记和像素比例，成片应按 9:16 竖屏显示。");
    }
  }
  if (!audio) errors.push("缺少 AAC 音轨。");
  else if (audio.codec_name !== "aac") errors.push("音频编码应为 AAC，实际为 " + (audio.codec_name || "未知") + "。");

  const container = Number(data.format?.duration), track = Number(video?.duration);
  const duration = Number.isFinite(container) ? container : track;
  const outside = n => n <= 0 || Math.abs(n - seconds) > tolerance;
  if (!Number.isFinite(duration)) errors.push("无法读取成片时长。");
  else if (outside(duration) || (Number.isFinite(track) && outside(track))) {
    const actual = outside(duration) ? duration : track;
    errors.push((outside(duration) ? "成片" : "视频轨") + "时长应为 " + seconds + " ± 0.25 秒，实际为 " + actual + " 秒。");
  }
  return {errors, duration};
}

function main(args) {
  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    console.log(usage + "\n需要系统 ffprobe。默认检查 15 秒（±0.25 秒）、1080×1920 竖屏、H.264 和 AAC。");
    return 0;
  }
  try {
    const {file, seconds} = parseArgs(args);
    const {errors, duration} = inspect(probe(file), seconds);
    if (errors.length) {
      console.error("规格未通过\n" + errors.join("\n") + "\n" + reminder);
      return 1;
    }
    console.log("规格通过 · 1080×1920 · 9:16 · " + duration + " 秒 · H.264 + AAC\n" + reminder);
    return 0;
  } catch (error) {
    console.error("无法完成质检\n" + error.message);
    return 2;
  }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = {parseArgs, probe, inspect};
