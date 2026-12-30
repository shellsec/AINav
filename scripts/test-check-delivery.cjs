"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const {mkdtempSync, rmSync, rmdirSync} = require("node:fs");
const {tmpdir} = require("node:os");
const path = require("node:path");
const {parseArgs, probe, inspect} = require("../workflows/check-delivery.cjs");

const cli = require.resolve("../workflows/check-delivery.cjs");
const run = (cmd, args) => spawnSync(cmd, args, {encoding: "utf8", windowsHide: true, timeout: 30000});
const check = (...args) => run(process.execPath, [cli, ...args]);
const sample = () => ({
  format: {duration:"15.000000"},
  streams: [
    {codec_type:"video", codec_name:"h264", width:1080, height:1920, display_aspect_ratio:"9:16"},
    {codec_type:"audio", codec_name:"aac"}
  ]
});

test("delivery CLI accepts one file and optional positive duration", () => {
  assert.deepEqual(parseArgs(["demo.mp4"]), {file:"demo.mp4", seconds:15});
  assert.deepEqual(parseArgs(["--seconds", "30", "a b.mp4"]), {file:"a b.mp4", seconds:30});
  assert.equal(parseArgs(["a.mp4","--seconds=2.5"]).seconds, 2.5);
  for (const args of [[], ["a","b"], ["--bad","a"], ["a","--seconds=0"], ["a","--seconds"],
    ["a","--seconds","-3"], ["a","--seconds","NaN"], ["a","--seconds=20","--seconds=10"]]) {
    assert.throws(() => parseArgs(args));
  }
  assert.equal(check("--help").status, 0);
  assert.notEqual(check().status, 0);
});

test("URLs, media protocols, UNC paths and directories never reach ffprobe", () => {
  const unexpected = () => assert.fail("unexpected ffprobe call");
  for (const value of ["https://example.org/v.mp4", " RTSP://example.org/a", "file:///a", "pipe:0",
    "concat:a|b", "//server/share/video.mp4", "\\\\server\\share\\video.mp4", __dirname]) {
    assert.throws(() => probe(value, unexpected), /本地/);
  }
  assert.equal(check("https://example.org/video.mp4").status, 2);
});

test("ffprobe receives local file arguments, parses JSON and surfaces failures", () => {
  const data = probe(__filename, (exe, args) => {
    assert.equal(exe, "ffprobe");
    assert.equal(args[args.indexOf("-protocol_whitelist") + 1], "file");
    assert.equal(args[args.indexOf("-of") + 1], "json");
    assert.equal(path.basename(args.at(-1)), path.basename(__filename));
    return {status: 0, stdout: JSON.stringify(sample())};
  });
  assert.deepEqual(inspect(data), {duration:15, errors:[]});
  assert.throws(() => probe(__filename, () => ({error:{code:"ENOENT"}})), /PATH/);
  assert.throws(() => probe(__filename, () => ({status:1})), /读取失败/);
  assert.throws(() => probe(__filename, () => ({status:0, stdout:"invalid"})), /JSON/);
  assert.throws(() => inspect({}), /音视频流/);
});

test("duration tolerance includes both endpoints and checks video behind a longer container", () => {
  const data = sample();
  for (const duration of [14.75, 15, 15.25]) {
    data.format.duration = String(duration);
    assert.deepEqual(inspect(data).errors, []);
  }
  for (const duration of [14.749, 15.251, 30, "N/A"]) {
    data.format.duration = String(duration);
    assert.match(inspect(data).errors.join(), /时长/);
  }
  data.format.duration = "30";
  assert.deepEqual(inspect(data, 30).errors, []);
  data.streams[0].duration = "15";
  assert.match(inspect(data, 30).errors.join(), /视频轨/);
  delete data.format;
  assert.deepEqual(inspect(data).errors, []);
});

test("check the default video, ignore cover art and catch missing or incorrect tracks", () => {
  const data = sample();
  data.streams.unshift({codec_type:"video", codec_name:"mjpeg", disposition:{attached_pic:1}});
  assert.deepEqual(inspect(data).errors, []);
  data.streams.push({codec_type:"video", codec_name:"hevc", width:720, height:1280, disposition:{default:1}});
  data.streams[2].codec_name = "opus";
  const errors = inspect(data).errors.join();
  assert.match(errors, /H\.264/);
  assert.match(errors, /1080×1920/);
  assert.match(errors, /AAC/);
  data.streams.length = 1;
  assert.equal(inspect(data).errors.length, 2);
});

test("rotation and non-square pixels cannot silently produce landscape playback", () => {
  for (const patch of [{tags:{rotate:"90"}}, {side_data_list:[{rotation:-90}]}, {display_aspect_ratio:"16:9"}]) {
    const data = sample();
    Object.assign(data.streams[0], patch);
    assert.match(inspect(data).errors.join(), /9:16/);
  }
});

test("real file smoke test with a silent color clip when FFmpeg and ffprobe are installed", t => {
  const encoders = run("ffmpeg", ["-hide_banner","-encoders"]);
  const aac = /\baac\s/.test(encoders.stdout || "") ? "aac" : "libfdk_aac";
  if (encoders.status !== 0 || !encoders.stdout.includes("libx264 ") || !encoders.stdout.includes(aac) ||
      run("ffprobe", ["-version"]).status !== 0) {
    return t.skip("Requires ffprobe and FFmpeg with libx264 and AAC");
  }
  const folder = mkdtempSync(path.join(tmpdir(), "ainav-delivery-"));
  const file = path.join(folder, "test clip.mp4");
  t.after(() => {
    rmSync(file, {force:true});
    rmdirSync(folder);
  });
  const encode = run("ffmpeg", ["-hide_banner","-loglevel","error","-nostdin",
    "-filter_complex","color=c=teal:s=1080x1920:r=10:d=15[v];anullsrc=r=48000:cl=stereo[a]",
    "-map","[v]","-map","[a]","-t","15",
    "-c:v","libx264","-preset","ultrafast","-threads","2","-c:a",aac,file]);
  assert.equal(encode.status, 0, encode.stderr || String(encode.error));
  const success = check(file);
  assert.equal(success.status, 0, success.stderr);
  assert.match(success.stdout, /规格通过/);
  assert.match(success.stdout, /人工播放/);
  const failure = check(file, "--seconds", "30");
  assert.equal(failure.status, 1, failure.stderr);
  assert.match(failure.stderr, /时长应为 30/);
  assert.equal(check(__filename).status, 2);
});
