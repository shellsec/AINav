const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('../workflows/studio-intake.json');

const nodes = new Map(workflow.nodes.map(n => [n.name, n]));
const branches = name => workflow.connections[name]?.main.map(output => output[0].node) || [];

// Exercise the exported Code nodes directly. These stubs do not run n8n or send requests.
function run(name, input = {}, previous = {}) {
  const get = json => ({ first: () => ({ json }) });
  const execute = new Function('$input', '$', '$execution', nodes.get(name).parameters.jsCode);
  const result = execute(get(input), key => get(previous[key]), { id: '7001' });
  assert.equal(result.length, 1);
  return result[0].json;
}
const inputs = nodes.get('订单设置').parameters.assignments.assignments;
const defaults = Object.fromEntries(inputs.map(field => [field.name, field.value]));
const sample = run('校验输入', defaults);
const fixture = run('示例回包');
const fields = JSON.parse(fixture.message.content);
function check(content = fields, settings = sample) {
  const message = { content: typeof content === 'string' ? content : JSON.stringify(content) };
  return run('核对原文与缺项', { message }, { '校验输入': settings });
}
const wait = nodes.get('人工核对订单').parameters;
const decision = wait.formFields.values[0];
const [reject, accept] = decision.fieldOptions.values.map(v => v.option);
function approve(result, choice) {
  return run('派工清单', { [decision.fieldLabel]: choice }, { '核对原文与缺项': result });
}

test('inactive, manual-only workflow with a single local request and no stored credentials', () => {
  assert.equal(workflow.active, false);
  assert.equal(nodes.size, workflow.nodes.length);
  assert.equal(new Set(workflow.nodes.map(n => n.id)).size, nodes.size);
  const reached = new Set(['手动收单']);
  for (const name of reached) {
    const node = nodes.get(name);
    assert.ok(node, name);
    assert.match(node.type, /^n8n-nodes-base\.(manualTrigger|set|code|if|httpRequest|wait|noOp)$/);
    assert.ok(!node.credentials && !node.disabled && !node.continueOnFail);
    for (const next of branches(name)) reached.add(next);
  }
  assert.equal(reached.size, nodes.size);
  const requests = workflow.nodes.filter(n => n.type.endsWith('.httpRequest'));
  assert.equal(requests.length, 1);
  assert.equal(requests[0].parameters.method, 'POST');
  assert.equal(requests[0].parameters.url, 'http://127.0.0.1:11434/api/chat');
  assert.equal(requests[0].parameters.options.redirect.redirect.followRedirects, false);
  assert.deepEqual(branches('演示模式'), ['示例回包', '组装提取请求']);
  assert.deepEqual(branches('示例回包'), ['核对原文与缺项']);
  assert.deepEqual(branches('组装提取请求'), ['本机 Ollama']);
  assert.deepEqual(branches('本机 Ollama'), ['核对原文与缺项']);
  assert.deepEqual(branches('信息齐全'), ['人工核对订单', '退回补充']);
  assert.deepEqual(branches('人工核对订单'), ['派工清单']);
  assert.deepEqual(branches('退回补充'), []);
  assert.deepEqual(branches('派工清单'), []);
  for (const [name, key, value] of [['演示模式', 'mode', 'demo'], ['信息齐全', 'status', '待人审']]) {
    const condition = nodes.get(name).parameters.conditions.conditions[0];
    assert.equal(condition.leftValue, '={{ $json.' + key + ' }}');
    assert.equal(condition.operator.operation, 'equals');
    assert.equal(condition.rightValue, value);
  }
});

test('demo input stays local, and local mode requires a real brief and a local model', () => {
  assert.equal(sample.mode, 'demo');
  const settings = { ...defaults, mode: 'local' };
  assert.throws(() => run('校验输入', settings), /脱敏/);
  const filled = { ...settings, customerBrief: '咖啡店定制订单' };
  assert.throws(() => run('校验输入', { ...filled, model: 'test:cloud' }), /本机模型/);
  const local = run('校验输入', filled);
  const body = run('组装提取请求', local);
  assert.equal(body.messages[1].content, '咖啡店定制订单');
  assert.equal(body.stream, false);
  assert.equal(body.keep_alive, 0);
  assert.equal(body.format.additionalProperties, false);
  assert.deepEqual(body.format.required.sort(), Object.keys(fields).sort());
  assert.deepEqual(Object.keys(body.format.properties).sort(), Object.keys(fields).sort());
});

test('missing, ungrounded, invalid or hostile input cannot yield a dispatch list', () => {
  const failures = [
    'not json', null, {}, [], { ...fields, 审核决定: accept },
    { ...fields, product: '虚构新品' }, { ...fields, budget: '99元' },
    { ...fields, revisions: 1 }, { ...fields, images: '0张' }, { ...fields, voice: '' },
  ];
  for (const key of Object.keys(fields)) failures.push({ ...fields, [key]: undefined });
  for (const response of failures) {
    const result = check(response);
    assert.equal(result.status, '待补充');
    assert.ok(result.questions.length > 0);
    assert.deepEqual(approve(result, accept).tasks, []);
  }
  const noVoice = { ...sample, brief: sample.brief.replace('含普通话配音', '不含普通话配音') };
  assert.equal(check(fields, noVoice).status, '待补充');
  const unsafe = check(fields, { ...sample, brief: sample.brief + '<img src=x>' });
  assert.ok(!unsafe.review.includes('<img'));
});

test('only affirmative human review releases the plan, timeout stays blocked', () => {
  const review = check();
  assert.equal(review.status, '待人审');
  assert.deepEqual(review.tasks, []);
  assert.equal(wait.resume, 'form');
  assert.equal(wait.limitWaitTime, true);
  assert.equal(wait.resumeAmount, 24);
  assert.equal(wait.resumeUnit, 'hours');
  assert.equal(decision.requiredField, true);
  for (const response of [reject, '通过', null, undefined]) {
    assert.deepEqual(approve(review, response).tasks, []);
  }
  assert.deepEqual(run('派工清单', review, { '核对原文与缺项': review }).tasks, []);
  const { order, tasks } = approve(review, accept);
  assert.equal(order.product, '陶杯');
  assert.deepEqual([order.variants, order.images, order.duration, order.budget, order.revisions], [1, 6, 15, 399, 1]);
  assert.equal(tasks.filter(t => t.stage === '竖屏镜头').length, 3);
  assert.equal(tasks.find(t => t.stage === '配音').deliverable, '15 秒配音');
  assert.equal(tasks.at(-1).stage, '交付前终审');
  const done = new Set();
  for (const task of tasks) {
    assert.match(task.id, /^OPC-7001-/);
    assert.ok(!done.has(task.id));
    assert.ok(task.dependsOn.every(id => done.has(id)));
    done.add(task.id);
  }
});

test('non-demo quantities determine the shot count and final trim', () => {
  const local = { ...sample, mode: 'local', brief: sample.brief.replace('15秒', '12秒').replace('6张', '9张') };
  const review = check({ ...fields, duration: '12秒', images: '9张' }, local);
  const { mode, tasks } = approve(review, accept);
  assert.equal(mode, 'local');
  assert.equal(tasks.find(t => t.stage === '商品图').deliverable, '9 张场景图');
  const clips = tasks.filter(t => t.stage === '竖屏镜头');
  assert.equal(clips.length, 3);
  assert.match(clips.at(-1).deliverable, /剪入 2 秒/);
});
