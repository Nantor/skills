'use strict';

const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadRuntime } = require('./runtime.cjs');
const { createEnv, sample } = require('../examples/render.cjs');

const EXPECTED = {
  filters: `abs batch capitalize center d default dictsort dump e escape first float
    forceescape groupby indent int join last length list lower nl2br random reject
    rejectattr replace reverse round safe select selectattr slice sort string striptags
    sum title trim truncate upper urlencode urlize wordcount`.split(/\s+/),
  tests: `callable defined divisibleby eq equalto escaped even falsy ge greaterthan gt iterable
    le lessthan lower lt mapping ne null number odd sameas string truthy undefined upper`.split(/\s+/),
  globals: ['cycler', 'joiner', 'range'],
};

// Names that only exist from a given release onward; older releases are not expected to register them.
const ADDED_IN = { filters: { reject: '3.2.2', select: '3.2.2' } };

function isOlder(version, minimum) {
  const parts = value => value.split('.').map(part => Number.parseInt(part, 10) || 0);
  const [actual, wanted] = [parts(version), parts(minimum)];
  for (let i = 0; i < wanted.length; i += 1) {
    if ((actual[i] || 0) !== wanted[i]) return (actual[i] || 0) < wanted[i];
  }
  return false;
}

function inventory(nunjucks, version, entry) {
  const env = new nunjucks.Environment([], { autoescape: true });
  const registrations = {};
  for (const [category, catalogue] of Object.entries(EXPECTED)) {
    const since = ADDED_IN[category] || {};
    const expected = catalogue.filter(name => !(version && since[name] && isOlder(version, since[name])));
    const table = env[category];
    assert.ok(table, `Cannot inspect env.${category} in this build`);
    const names = Object.keys(table).sort();
    const byFunction = new Map();
    for (const name of names) {
      const value = table[name];
      if (typeof value !== 'function') continue;
      if (!byFunction.has(value)) byFunction.set(value, []);
      byFunction.get(value).push(name);
    }
    registrations[category] = {
      names,
      sharedFunctionAliases: [...byFunction.values()].filter(group => group.length > 1),
      catalogueOnly: expected.filter(name => !names.includes(name)).sort(),
      runtimeOnly: names.filter(name => !expected.includes(name)),
    };
  }
  const methods = Object.getOwnPropertyDescriptors(Object.getPrototypeOf(env));
  return {
    version, entry, registrations,
    moduleExports: Object.keys(nunjucks).sort().map(name => ({ name, type: typeof nunjucks[name] })),
    environmentMethods: Object.keys(methods).filter(name => name !== 'constructor' && typeof methods[name].value === 'function').sort(),
  };
}

function checkInventory(report) {
  const mismatches = Object.entries(report.registrations)
    .filter(([, row]) => row.catalogueOnly.length || row.runtimeOnly.length);
  assert.equal(mismatches.length, 0, `Stock registration names differ:\n${JSON.stringify(Object.fromEntries(mismatches), null, 2)}`);
}

function callbackResult(start) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Render callback did not complete within 5 seconds')), 5000);
    const done = (err, result) => {
      clearTimeout(timeout);
      if (err) reject(err);
      else resolve(result);
    };
    try { start(done); } catch (error) { done(error); }
  });
}

function makeMemoryLoader(nunjucks, entries) {
  return new class extends nunjucks.Loader {
    getSource(name) {
      return Object.hasOwn(entries, name) ? { src: entries[name], path: name, noCache: true } : null;
    }
  }();
}

async function smoke(nunjucks) {
  const env = new nunjucks.Environment([], { autoescape: true });
  const str = (source, data) => env.renderString(source, data || {});

  assert.equal(str('{{ text }}', { text: '<b> &' }), '&lt;b&gt; &amp;');
  assert.equal(str('{{ "<b>" | safe }}'), '<b>'); // The test value is trusted.
  assert.equal(str('{{ missing | d("fallback") }}|{{ 0 | default(7) }}|{{ 0 | default(7, true) }}'), 'fallback|0|7');
  assert.equal(str('A {{- "B" -}} C{# not emitted #}'), 'ABC');
  assert.equal(str('{% raw %}{{ x }}{% endraw %}|{% verbatim %}{% x %}{% endverbatim %}'), '{{ x }}|{% x %}');
  assert.equal(str('{% if 1 is odd %}{{ "o" ~ "k" }}{% else %}no{% endif %}'), 'ok');
  assert.equal(str('{{ "x" in xs }}|{{ "z" not in xs }}', { xs: ['x'] }), 'true|true');
  assert.equal(str('{% for value in xs %}{{ loop.index }}={{ value }};{% else %}empty{% endfor %}', { xs: [5, 6] }), '1=5;2=6;');
  assert.equal(str('{% for value in xs %}{{ value }}{% else %}empty{% endfor %}', { xs: [] }), 'empty');
  assert.equal(str('{% switch x %}{% case "a" %}A{% default %}Other{% endswitch %}', { x: 'a' }), 'A');
  assert.equal(str('{% switch x %}{% case "a" %}A{% default %}Other{% endswitch %}', { x: 'z' }), 'Other');
  assert.equal(str('{% set label %}go{% endset %}{% filter upper %}{{ label }}{% endfilter %}'), 'GO');
  assert.equal(str('{% macro frame() %}[{{ caller("x") }}]{% endmacro %}{% call(v) frame() %}{{ v }}{% endcall %}'), '[x]');
  assert.equal(str('{{ range(1, 4) | join(",") }}'), '1,2,3');

  const strict = new nunjucks.Environment([], { throwOnUndefined: true });
  assert.throws(() => strict.renderString('{{ missing }}'), /undefined|null/i);
  const alternate = new nunjucks.Environment([], { tags: { variableStart: '[[', variableEnd: ']]' } });
  assert.equal(alternate.renderString('Hello [[ name ]]', { name: 'Ada' }), 'Hello Ada');

  const page = createEnv(nunjucks);
  const html = page.render('page.njk', sample);
  assert.match(html, /<title>Tools &amp; supplies – Catalogue<\/title>/);
  assert.match(html, /<strong>Tape &lt;large&gt;<\/strong>/);
  assert.match(html, /<span class="badge badge-info">Pending<\/span>/);
  assert.match(page.render('page.njk', { ...sample, items: [] }), /<p>No items\.<\/p>/);
  assert.equal(page.renderString('before{% include "not-present.njk" ignore missing %}after'), 'beforeafter');

  // Ordering assertions do not depend on elapsed time.
  const entries = {
    'async-parent.njk': '{% asyncEach value in values %}{% include "async-item.njk" %}{% endeach %}',
    'async-item.njk': '{{ value | delayed }}',
  };
  const asyncEnv = new nunjucks.Environment(makeMemoryLoader(nunjucks, entries), { autoescape: true });
  const events = [];
  asyncEnv.addFilter('delayed', (value, cb) => {
    events.push(`start:${value}`);
    setTimeout(() => {
      events.push(`end:${value}`);
      if (value === 'error') cb(new Error('intentional async failure'));
      else cb(null, value.toUpperCase());
    }, value === 'a' ? 15 : 1);
  }, true);
  const values = { values: ['a', 'b'] };
  assert.equal(await callbackResult(done => asyncEnv.render('async-parent.njk', values, done)), 'AB');
  assert.deepEqual(events, ['start:a', 'end:a', 'start:b', 'end:b']);
  events.length = 0;
  const parallel = '{% asyncAll value in values %}{{ value | delayed }}{% endall %}';
  assert.equal(await callbackResult(done => asyncEnv.renderString(parallel, values, done)), 'AB');
  assert.deepEqual(events.slice(0, 2), ['start:a', 'start:b']);
  await assert.rejects(callbackResult(done => asyncEnv.renderString('{{ "error" | delayed }}', {}, done)), /intentional async failure/);
}

function probes(nunjucks) {
  const templates = {
    'exports.njk': '{% set publicValue = "public" %}{% set _privateValue = "private" %}{% macro show() %}{{ word | default("missing") }}{% endmacro %}',
    'partial.njk': '{{ word | default("missing") }}{% set word = "partial" %}',
    'base.njk': '{% block content %}base{% endblock %}',
  };
  const env = new nunjucks.Environment(makeMemoryLoader(nunjucks, templates), { autoescape: true });
  const makeWhitespaceEnv = options => new nunjucks.Environment([], options);
  const report = (label, fn) => {
    try { console.log(`${label}: ${JSON.stringify(fn())}`); }
    catch (error) { console.log(`${label}: ERROR ${JSON.stringify(error.message)}`); }
  };
  const p = (label, source, data) => report(label, () => env.renderString(source, data || {}));
  p('null literal and test', '{{ null is none }}|{{ none is defined }}|{{ missing is none }}');
  p('inline conditional without else', '{{ "value" if false }}');
  p('unary plus / chained power', '{{ +2 }}|{{ 2 ** 3 ** 2 }}');
  p('regex flags', '{{ "A a" | replace(r/a/gi, "b") }}');
  p('elseif alias', '{% if false %}no{% elseif true %}yes{% endif %}');
  p('comment hyphens', 'left {#- comment -#} right');
  p('CRLF with trim/lstrip defaults', 'a\r\n  {% if true %}\r\n  b\r\n  {% endif %}\r\nc');
  report('CRLF with trimBlocks/lstripBlocks', () => makeWhitespaceEnv({ trimBlocks: true, lstripBlocks: true }).renderString('a\r\n  {% if true %}\r\n  b\r\n  {% endif %}\r\nc'));
  p('new and existing bindings in loop', '{% set a="outer" %}{% for x in [1] %}{% set a="loop" %}{% set b=2 %}{% endfor %}{{ a }}|{{ b | default("missing") }}');
  p('new and existing bindings in if', '{% set a="outer" %}{% if true %}{% set a="if" %}{% set b=2 %}{% endif %}{{ a }}|{{ b | default("missing") }}');
  p('macro write scope', '{% set a="outer" %}{% macro change() %}{% set a="macro" %}{{ a }}{% endmacro %}{{ change() }}|{{ a }}');
  p('include context and writes', '{% set word="outer" %}{% include "partial.njk" %}|{{ word }}');
  p('multiple set targets', '{% set a, b = 1 %}{{ a }}|{{ b }}');
  p('captured markup with escaping', '{% set a %}<b>{{ label }}</b>{% endset %}{{ a }}', { label: '<hi>' });
  p('filtered block with escaping', '{% filter upper %}<b>{{ label }}</b>{% endfilter %}', { label: '<hi>' });
  p('include explicit context modifier', '{% include "partial.njk" without context %}');
  p('imports with and without context', '{% set word="caller" %}{% import "exports.njk" as a with context %}{% import "exports.njk" as b without context %}{{ a.show() }}|{{ b.show() }}');
  p('exports and private name', '{% import "exports.njk" as exp %}{{ exp.publicValue }}|{{ exp._privateValue | default("private not imported") }}');
  p('named endblock', '{% extends "base.njk" %}{% block content %}child: {{ super() }}{% endblock content %}');
  p('switch strictness', '{% switch value %}{% case 1 %}number{% case "1" %}string{% endswitch %}', { value: '1' });
  p('adjacent switch cases', '{% switch value %}{% case "a" %}{% case "b" %}A/B{% default %}other{% endswitch %}', { value: 'a' });
  p('object loop metadata', '{% for key, val in obj %}{{ loop.index }}/{{ loop.length }}:{{ key }}={{ val }};{% endfor %}', { obj: { a: 1, b: 2 } });
  p('iterable Set and Map loops', '{% for item in set %}{{ item }};{% endfor %}|{% for key, value in map %}{{ key }}={{ value }};{% endfor %}', { set: new Set(['a', 'b']), map: new Map([['a', 1]]) });
  p('asyncEach else, synchronous body', '{% asyncEach v in [] %}hit{% else %}empty{% endeach %}');
  p('asyncAll else, synchronous body', '{% asyncAll v in [] %}hit{% else %}empty{% endall %}');
  p('filter selection', '{{ [1, 2, 3, 4] | select("even") | join(",") }}|{{ [1, 2, 3, 4] | reject("divisibleby", 2) | join(",") }}');
  p('URL and line break filters under escape', '{{ "https://example.org" | urlize }}|{{ label | nl2br }}', { label: '<hi>\nnext' });
  p('negative parity', '{{ (-3) is odd }}|{{ (-2) is even }}');
  p('safe text and type test', '{{ ("<b>" | safe) is string }}');
  report('precompiled round trip (trusted fixture)', () => {
    assert.equal(typeof nunjucks.precompileString, 'function');
    assert.equal(typeof nunjucks.PrecompiledLoader, 'function');
    const browser = { window: {} };
    const bundle = nunjucks.precompileString('Hello {{ name }}', { name: 'fixture.njk', env });
    vm.runInNewContext(bundle, browser, { timeout: 1000 });
    const runtime = new nunjucks.Environment(new nunjucks.PrecompiledLoader(browser.window.nunjucksPrecompiled));
    return runtime.render('fixture.njk', { name: 'Ada' });
  });
}

async function main(args) {
  const usage = 'Usage: node verify.cjs [--inventory] [--strict-inventory] [--probe] [--expect-version=X.Y.Z]';
  if (args.includes('--help')) { console.log(usage); return; }
  for (const arg of args) {
    assert.ok(['--inventory', '--strict-inventory', '--probe'].includes(arg) || /^--expect-version=[^=\s]+$/.test(arg), `Unknown option: ${arg}\n${usage}`);
  }
  const pin = args.find(arg => arg.startsWith('--expect-version='))?.slice('--expect-version='.length);
  const { nunjucks, version, entry } = loadRuntime();
  if (pin) assert.equal(version, pin, `Expected Nunjucks ${pin}; resolved ${version || 'unknown'} at ${entry}`);
  if (args.includes('--inventory') || args.includes('--strict-inventory')) {
    const report = inventory(nunjucks, version, entry);
    if (args.includes('--inventory')) console.log(JSON.stringify(report, null, 2));
    if (args.includes('--strict-inventory')) checkInventory(report);
  }
  if (!args.includes('--inventory') && !args.includes('--probe')) {
    await smoke(nunjucks);
    console.log(`Nunjucks ${version || '(unknown version)'}: smoke checks passed.`);
  }
  if (args.includes('--probe')) {
    console.log(`Nunjucks ${version || '(unknown version)'}: observations (errors may be informative).`);
    probes(nunjucks);
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
