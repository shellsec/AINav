const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const { createHash } = require('node:crypto');
const lab = require('../imagination-core.js');
const read = name => readFileSync(resolve(__dirname, '..', name));
const source = name => read(name).toString('utf8');

test('实验门槛使用事先确定的样本和成功数，未收齐不能判为通过', () => {
  const plan = lab.fresh('menu');
  assert.equal(lab.validate(plan), null);
  assert.equal(lab.verdict(plan, '2', '2'), '样本不足');
  assert.equal(lab.verdict(plan, '5', '4'), '达到本轮门槛');
  assert.equal(lab.verdict(plan, '5', '3'), '未达到门槛');
  for (const [n,k] of [['1','2'], ['6','5'], ['-1','0'], ['2','1.3'], ['','0']]) {
    assert.throws(() => lab.verdict(plan, n, k));
  }
  assert.equal(lab.validate({...plan, k: 6})[0], 'k');
  assert.equal(lab.plus('2026-12-30', 7), '2027-01-06');
});

test('研究检索准确传递中文、空格和特殊符号', () => {
  assert.equal(lab.queries('').length, 0);
  const list = lab.queries('茶 & #');
  assert.equal(list.length, 6);
  for (const {q,url} of list) {
    assert.ok(q.includes('茶 & #'));
    assert.equal(new URL(url).searchParams.get('q'), q);
  }
});

test('工作室 60 问覆盖 10 个环节，题目、答案、动作、验收、修正和站内入口完整', () => {
  const rows = [];
  for (const category of ['tech', 'market', 'business']) {
    runInNewContext(source(`playbook-${category}.js`), {window:{STUDIO_QUESTIONS:rows}});
  }
  assert.equal(rows.length, 60);
  assert.equal(new Set(rows.map(row => row[0])).size, 60);
  const groups = new Set(rows.map(row => row[1]));
  assert.equal(groups.size, 10);
  for (const group of groups) assert.equal(rows.filter(row => row[1] === group).length, 6);
  for (const origin of ['已问','补充']) assert.equal(rows.filter(row => row[2] === origin).length, 30);
  const projects = [];
  for (const kind of ['creator','ops','studio']) {
    runInNewContext(source(`projects-${kind}.js`), {window:{PROJECTS:projects}});
  }
  for (const row of rows) {
    assert.equal(row.length, 10);
    assert.ok(row.every(field => field.trim().length > 0), row[0]);
    const [file, anchor] = row[8].split('#');
    const html = source(file);
    if (file === 'studio-projects.html' && anchor) {
      assert.ok(projects.some(p => p.id === anchor), row[8]);
    } else if (anchor) assert.ok(html.includes(`id="${anchor}"`), row[8]);
  }
  assert.equal(read('studio-examples/playbook/guide.pdf').subarray(0,5).toString(), '%PDF-');
});

test('获客渠道有操作建议和来源，30 秒成片与制作记录相符', () => {
  const channels = runInNewContext(source('traffic-channels.js') + '\n;TrafficChannels');
  assert.equal(new Set(channels.map(c => c.id)).size, 5);
  for (const c of channels) {
    assert.ok(c.open && c.action && c.metric && c.boundary && c.rule);
    assert.equal(new URL(c.source).protocol, 'https:');
  }
  const report = JSON.parse(source('studio-examples/traffic/demo.json'));
  assert.equal(report.segments.length, 13);
  assert.equal(Number(report.streams[0].duration), 30);
  assert.equal(Number(report.streams[0].nb_read_frames), 750);
  const video = read('studio-examples/traffic/demo.mp4');
  assert.equal(video.length, report.bytes);
  assert.equal(createHash('sha256').update(video).digest('hex'), report.sha256);
});
