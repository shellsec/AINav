const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { sets, weeks, scores, error, match, checklist } = require('../model-field.js');
const security = require('../security-catalog.js');
const specialist = require('../specialist-catalog.js');
const nav = require('../subpage-nav-html.js');
const read = file => readFileSync(join(__dirname, '..', file), 'utf8');

test('security metrics use raw window counts and the right denominators', () => {
  const [a,b] = sets.map(scores);
  assert.equal(a.total, 434);
  assert.equal(a.queue, 35);
  assert.equal(a.precision, 25/35);
  assert.equal(a.recall, 25/28);
  assert.equal(a.f1.toFixed(2), '0.79');
  assert.equal(b.total, 41895);
  assert.equal(b.queue, 65);
  assert.equal(b.f1.toFixed(2), '0.52');
  assert.ok(a.precision > b.precision && a.recall < b.recall);
});

test('the two illustrative weeks compare daily absolute errors, not net sales', () => {
  assert.deepEqual(error({actual:[3,4],guess:[4,3],prior:[6,6]}), {total:7,miss:2,baseline:5});
  const [regular, promo] = weeks.map(error);
  assert.equal(regular.total,204);
  assert.equal(promo.total,275);
  assert.ok(regular.miss < regular.baseline);
  assert.ok(promo.miss > promo.baseline);
  for (const w of weeks) assert.ok([w.actual,w.guess,w.prior].every(s => s.length===7 && s.every(Number.isFinite)));
});

for (const [key,catalog,size] of [['security', security,12],['specialist',specialist,14]]) {
  const page = key+'-models.html';
  test(page+' has working sources, tests and device tiers for each task', () => {
    const { models, categories } = catalog;
    assert.equal(models.length, size);
    assert.equal(new Set(models.map(m => m.id)).size,size);
    assert.equal(new Set(models.map(m => m.repo)).size,size);
    for (const m of models) {
      for (const k of ['title','spec','task','use','test','limit','license']) assert.ok(m[k]?.trim(), m.id+' '+k);
      assert.match(m.repo,/^[\w.-]+\/[\w.-]+$/);
      if (m.evidence) assert.ok(m.proof && new URL(m.evidence).protocol === 'https:');
      assert.ok([0,8,12,16,24].includes(m.tier));
      assert.ok(categories[m.group]);
    }
    categories.forEach((_, i) => assert.ok(match(models,i,'','').length));
    for (const d of ['0','8','12','16','24']) assert.deepEqual(match(models,-1,d,''),models.filter(m=>m.tier<=+d));
    assert.equal(match(models,-1,'','nomatch-000').length,0);
    const list=match(models,-1,'0',key==='security'?'  OpenAI   脱敏 ':'hy-MT3');
    assert.equal(list.length,1);
    const doc=checklist(key,list);
    assert.ok(doc.includes(list[0].test) && doc.includes(list[0].repo));
    assert.ok(!doc.includes(models.find(m=>m.id!==list[0].id).repo));
  });
  test(page+' is linked in the build source, all generated navs and the local model hub', () => {
    assert.ok(nav.getPlanNavLinks().some(x=>x.href===page));
    assert.ok(nav.getHomeTopPlanLinks().some(x=>x.href===page));
    for (const f of ['index.html','plan-nav.js','sitemap.xml','free-tier.html','ai-encyclopedia-2026.html','model-plan.html','local-ai.html','local-model-plan.html']) assert.ok(read(f).includes(page),f);
    const html=read(page);
    assert.ok(html.includes(key+'-catalog.js') && html.includes('model-field.js'));
    assert.match(html,/<img src="art\/\w+.jpg"[^>]+alt="[^"]+"/);
    assert.ok(html.includes(size+' 款'));
  });
}
test('guide diagrams and reference art retain accessible fallbacks', () => {
  for (const f of ['agent-plan','coding-plan','search-plan','music-plan','learning-plan','skill-plan','edge-model-plan','model-finder','token-optimization','low-filter-api-plan','opc-global','opc-resources']) {
    assert.ok(read(f+'.html').includes('data-visual='),f);
  }
  const ft = read('free-tier.html');
  assert.ok(ft.indexOf('function fallbackIcon') >= 0 && ft.indexOf('function fallbackIcon') < ft.indexOf('onerror="fallbackIcon(this)"'));
  assert.ok(read('index.html').includes(nav.buildHomeTopPlansHtml()));
  for (const f of ['free-tier.html','ai-encyclopedia-2026.html']) assert.ok(read(f).includes(nav.buildSubpageNav(f)));
});
