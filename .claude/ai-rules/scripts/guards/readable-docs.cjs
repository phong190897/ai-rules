// Managed by ai-rules. Do not edit; overwritten on sync.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Files written for tools and agents, not for people: they never need an .html page.
const SKIP_NAMES = /^(readme(\..*)?|claude\.md|claude\.local\.md|agents\.md|gemini\.md|skill\.md|memory\.md)$/i;
const SKIP_DIRS = new Set(['.claude', 'memory', 'rules', 'skills', '.github', 'node_modules', '.git']);
const OPT_OUT = '<!-- no-html -->';

// After a .md file is written: a reminder when the .html beside it is missing or older, otherwise null.
function checkReadableDoc(filePath, projectDir) {
  if (typeof filePath !== 'string' || !/\.md$/i.test(filePath)) return null;
  const abs = path.resolve(projectDir || process.cwd(), filePath);
  if (SKIP_NAMES.test(path.basename(abs))) return null;
  if (abs.split(/[\\/]+/).slice(0, -1).some((p) => SKIP_DIRS.has(p.toLowerCase()))) return null;
  // The opt-out counts only on a line of its own, so a doc that mentions it is still checked.
  if (!fs.existsSync(abs) || /^\s*<!-- no-html -->\s*$/m.test(fs.readFileSync(abs, 'utf8'))) return null;
  const md = path.basename(abs);
  const html = abs.replace(/\.md$/i, '.html');
  const name = path.basename(html);
  if (!fs.existsSync(html)) {
    return `ai-rules: ${md} is a document for people but has no ${name} beside it. Create it with `
      + `\`ai-rules-readable-docs\` before your final report. Skip only if ${md} is not meant for a person `
      + `(then tell the user, or add ${OPT_OUT} to it).`;
  }
  if (fs.statSync(html).mtimeMs < fs.statSync(abs).mtimeMs) {
    return `ai-rules: ${md} changed after ${name}. Update ${name} to match (\`ai-rules-readable-docs\`) before your final report.`;
  }
  return null;
}

module.exports = { checkReadableDoc };
