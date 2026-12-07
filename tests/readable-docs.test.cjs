const test = require('node:test'); const assert = require('node:assert');
const fs = require('node:fs'); const path = require('node:path');
const { makeRepo, runHook } = require('./helpers.cjs');
const { checkReadableDoc } = require('../plugins/ai-rules/payload/managed/ai-rules/scripts/guards/readable-docs.cjs');

const MANAGED = 'plugins/ai-rules/payload/managed';
const later = (f) => { const t = new Date(Date.now() + 5000); fs.utimesSync(f, t, t); };

test('a human .md without an .html beside it gets a reminder', () => {
  const dir = makeRepo({ 'docs/plan.md': '# Plan\n' });
  const msg = checkReadableDoc(path.join(dir, 'docs/plan.md'), dir);
  assert.match(msg, /^ai-rules: plan\.md .*plan\.html/);
  assert.match(checkReadableDoc('docs/plan.md', dir), /plan\.html/, 'relative paths resolve against the project');
  assert.match(msg, /now, even for a draft.*before you ask the user to review or approve/, 'the page does not wait for approval');
});

test('an .html that is current and in the hub is quiet; an older one asks for an update', () => {
  const dir = makeRepo({ 'docs/plan.md': '# Plan\n', 'docs/plan.html': '<!DOCTYPE html>',
    'docs/index.html': '<a href="plan.html">Plan</a>' });
  const md = path.join(dir, 'docs/plan.md');
  later(path.join(dir, 'docs/plan.html'));
  assert.equal(checkReadableDoc(md, dir), null);
  const t = new Date(Date.now() + 10000); fs.utimesSync(md, t, t);
  assert.match(checkReadableDoc(md, dir), /^ai-rules: plan\.md changed after plan\.html/);
});

test('files for tools and agents, opt-outs and non-.md files are skipped', () => {
  const files = {
    'README.md': '#', 'readme.vi.md': '#', 'CLAUDE.md': '#', 'AGENTS.md': '#', 'GEMINI.md': '#',
    'docs/SKILL.md': '#', 'MEMORY.md': '#', '.claude/known-issues.md': '#', 'memory/a.md': '#',
    'rules/a.md': '#', 'skills/x/a.md': '#', '.github/pull_request_template.md': '#',
    'node_modules/p/a.md': '#', 'docs/opt.md': '# A\n<!-- no-html -->\n', 'docs/a.txt': 'x',
    'factory/docker/rules.md': '#', 'tasks/a/prompt.md': '#', 'docs/review.prompt.md': '#', 'prompts/a.md': '#',
    'starter/known-issues.md': '#', 'payload/catalog.md': '<!-- Managed by ai-rules. Do not edit; overwritten on sync. -->\n#',
    'docs/opt.html': 'x', 'docs/index.html': 'x',
  };
  const dir = makeRepo(files);
  for (const f of Object.keys(files)) assert.equal(checkReadableDoc(path.join(dir, f), dir), null, f);
  assert.equal(checkReadableDoc(path.join(dir, 'docs/missing.md'), dir), null);
  assert.equal(checkReadableDoc(undefined, dir), null);
});

test('the opt-out counts only on a line of its own', () => {
  const dir = makeRepo({ 'docs/notes.md': '# Notes\nAdd `<!-- no-html -->` to opt out.\n' });
  assert.match(checkReadableDoc(path.join(dir, 'docs/notes.md'), dir), /notes\.html/);
});

test('pages must be listed in the hub docs/index.html by their path relative to docs/', () => {
  const dir = makeRepo({ 'docs/specs/s.md': '# S\n', 'spike/r.md': '# R\n' });
  assert.match(checkReadableDoc(path.join(dir, 'docs/specs/s.md'), dir), /hub page docs\/index\.html \(link href="specs\/s\.html"/,
    'a missing page also asks for the hub line');
  fs.writeFileSync(path.join(dir, 'docs/specs/s.html'), 'x'); later(path.join(dir, 'docs/specs/s.html'));
  fs.writeFileSync(path.join(dir, 'spike/r.html'), 'x'); later(path.join(dir, 'spike/r.html'));
  assert.match(checkReadableDoc(path.join(dir, 'docs/specs/s.html'), dir), /^ai-rules: s\.html is not in the hub yet/,
    'writing the page checks the hub');
  assert.match(checkReadableDoc(path.join(dir, 'spike/r.md'), dir), /href="\.\.\/spike\/r\.html"/);
  fs.writeFileSync(path.join(dir, 'docs/index.html'), '<a href="specs/s.html">S</a><a href="../spike/r.html">R</a>');
  for (const f of ['docs/specs/s.md', 'docs/specs/s.html', 'spike/r.md']) assert.equal(checkReadableDoc(path.join(dir, f), dir), null, f);
  const outside = makeRepo({ 'n.md': '# N\n', 'n.html': 'x' }); later(path.join(outside, 'n.html'));
  assert.equal(checkReadableDoc(path.join(outside, 'n.md'), dir), null, 'no hub for a file outside the project');
});

test('post-tool hook adds the reminder after a Write, and the guard can be switched off', () => {
  const dir = makeRepo({ 'docs/spec.md': '# Spec\n' });
  const input = { hook_event_name: 'PostToolUse', tool_name: 'Write', session_id: 'rd',
    tool_input: { file_path: path.join(dir, 'docs/spec.md'), content: '# Spec\n' } };
  const on = runHook('hook-post-tool.cjs', input, { CLAUDE_PROJECT_DIR: dir });
  assert.equal(on.status, 0);
  assert.match(on.json.hookSpecificOutput.additionalContext, /spec\.html/);
  fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude/ai-rules.json'), JSON.stringify({ guards: { readableDocs: false } }));
  const off = runHook('hook-post-tool.cjs', input, { CLAUDE_PROJECT_DIR: dir });
  assert.equal(off.status, 0);
  assert.doesNotMatch(off.stdout, /spec\.html/);
});

test('the skill ships a self-contained template and diagram guide; the core rule points to it', () => {
  const dir = `${MANAGED}/skills/ai-rules-readable-docs`;
  const tpl = fs.readFileSync(`${dir}/template.html`, 'utf8');
  assert.ok(tpl.startsWith('<!DOCTYPE html>'));
  assert.doesNotMatch(tpl, /(src|href)="https?:/, 'template loads nothing from the network');
  assert.match(tpl, /prefers-color-scheme: dark/);
  assert.match(tpl, /<nav class="rel">/, 'pages link to the hub and their group');
  const hub = fs.readFileSync(`${dir}/hub-template.html`, 'utf8');
  assert.ok(hub.startsWith('<!DOCTYPE html>')); assert.doesNotMatch(hub, /(src|href)="https?:/);
  assert.match(fs.readFileSync(`${dir}/diagrams.md`, 'utf8'), /<svg class="diagram"/);
  const core = fs.readFileSync(`${MANAGED}/rules/ai-rules-core.md`, 'utf8');
  const shared = core.slice(0, core.indexOf('## Claude Code only'));
  assert.match(shared, /^- Readable docs: .*`ai-rules-readable-docs`/m);
  assert.match(shared, /^- Readable docs: .*before you ask .*approve.*[Dd]rafts.*waiting for approval/m, 'drafts get a page before approval');
});
