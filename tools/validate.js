#!/usr/bin/env node
/* Checks a file before you import it under Settings, and says in plain words what is wrong.
   Run: npm run validate -- path/to/file.json   (several files are fine)
   It knows the three kinds of file described in docs/FILE-FORMATS.md. */
const fs = require('fs'), path = require('path');
const CATS = ['overview', 'loop', 'characters', 'abilities', 'infection', 'levels', 'enemies', 'sanctuary', 'health', 'narrative', 'presentation', 'art', 'pipelines'];
const LEVEL_FIELDS = ['title', 'meaning', 'flow', 'player'], REC_FIELDS = ['biome', 'level', 'type', 'title', 'description', 'confidence', 'delivery', 'dependencies', 'status', 'owner', 'next', 'question'];
let base = null; try { base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'starter', 'base.json'), 'utf8')); } catch (e) {}
function check(file) {
  const bad = [], warn = [], B = m => bad.push(m), W = m => warn.push(m); let j;
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { kind: '?', bad: ['It is not valid JSON: ' + e.message], warn }; }
  let kind = '?';
  if (/^workspace-base-/.test(j.schema || '')) {
    kind = 'story structure'; const s = j.structure || {};
    if (!Array.isArray(s.acts) || !s.acts.length) B('structure.acts must be a list of acts.');
    if (!s.chapters || typeof s.chapters !== 'object') B('structure.chapters is missing.');
    if (!Array.isArray(s.order) || !s.order.length) B('structure.order must list every level in play order.');
    const levels = new Set(); Object.entries(s.chapters || {}).forEach(([id, c]) => { if (!['special', 'biome', 'single'].includes(c.kind)) B('Chapter "' + id + '" has kind "' + c.kind + '". Use special, biome or single.'); (c.levels || []).forEach(k => levels.add(k)); if (c.kind === 'biome' && (c.levels || []).join() !== ['1', '2', '4', 'Boss'].map(n => id + '-' + n).join()) W('World "' + id + '" should have the levels ' + id + '-1, -2, -4 and -Boss. Other shapes are untested.'); });
    (s.acts || []).forEach(a => (a.chapters || []).forEach(c => { if (!(s.chapters || {})[c]) B('Act "' + a.id + '" names the chapter "' + c + '", which is not in structure.chapters.'); }));
    (s.order || []).forEach(k => { if (!levels.has(k)) B('structure.order has "' + k + '", which no chapter owns.'); }); levels.forEach(k => { if (!(s.order || []).includes(k)) B('Level "' + k + '" is missing from structure.order.'); });
    if (!(s.chapters || {}).sanctuary) W('There is no chapter with the id "sanctuary". The workspace expects one for the place the player returns to.');
    Object.entries(j.content || {}).forEach(([k, v]) => { if (!v || typeof v !== 'object' || typeof v.value !== 'string') B('content["' + k + '"] must look like { "value": "...", "original": "..." }.'); });
    levels.forEach(k => { if (!(j.content || {})['level.' + k + '.title']) W('Level "' + k + '" has no title text (content key level.' + k + '.title).'); if (!(j.stages || {})[k]) B('stages["' + k + '"] is missing. Copy the shape from starter/base.json.'); });
    Object.entries(j.docs || {}).forEach(([id, d]) => (d.blocks || []).forEach(b => { if (!(j.content || {})[b.k]) B('Document "' + id + '" points at the text "' + b.k + '", which is not in content.'); }));
  } else if (j.schema === 'workspace-design-base-1') {
    kind = 'design pages'; const ids = new Set();
    if (!Array.isArray(j.topics) || !j.topics.length) B('topics must be a list of pages.');
    (j.topics || []).forEach((t, i) => { const n = 'Page ' + (t.id || '#' + (i + 1)); if (!t.id || !/^[a-z0-9][a-z0-9-]{1,60}$/.test(t.id)) B(n + ': the id must be lower-case letters, digits and hyphens.'); if (ids.has(t.id)) B(n + ': the id is used twice.'); ids.add(t.id);
      if (!t.title) B(n + ' has no title.'); if (!CATS.includes(t.category)) B(n + ': the category "' + t.category + '" does not exist. Use one of: ' + CATS.join(', ') + '.');
      if (!Array.isArray(t.blocks) || !t.blocks.length) W(n + ' has no text.'); (t.blocks || []).forEach(b => { if (!['h', 'p'].includes(b.t)) W(n + ': block type "' + b.t + '" is not one this guide covers. Use h for a heading and p for a paragraph.'); if (typeof (j.content || {})[b.k] !== 'string') B(n + ' points at the text "' + b.k + '", which is not a string in content.'); });
      ['designStatus', 'implStatus'].forEach(f => { if (!t[f]) W(n + ' has no ' + f + '. Use "draft" and "not_assessed" when unsure.'); }); });
    Object.entries(j.content || {}).forEach(([k, v]) => { if (typeof v !== 'string') B('content["' + k + '"] must be a plain string in this kind of file.'); });
    (j.questions || []).forEach((q, i) => { if (!q.id || !q.target || !q.text) B('Question #' + (i + 1) + ' needs id, target and text.'); else if (/^dtopic:/.test(q.target) && !ids.has(q.target.slice(7))) W('Question "' + q.id + '" is about the page "' + q.target.slice(7) + '", which is not in this file.'); });
    if (!j.sources) B('Add "sources": {} and "sourceText": {} even when they are empty.');
  } else if (j.contentSnapshot || (j.records && !j.schema)) {
    kind = 'texts and story beats'; const keys = base ? new Set(Object.keys(base.content)) : null, order = base ? new Set(base.structure.order) : null;
    if (j.schema) B('This kind of file must not have a "schema" field.');
    Object.entries(j.contentSnapshot || {}).forEach(([k, v]) => { if (typeof v !== 'string') B('contentSnapshot["' + k + '"] must be a string.'); const m = /^level\.([^.]+)\.(\w+)$/.exec(k); if (m) { if (!LEVEL_FIELDS.includes(m[2])) W('"' + k + '": the fields the level page shows are ' + LEVEL_FIELDS.join(', ') + '.'); if (order && !order.has(m[1])) W('"' + k + '": the starter structure has no level "' + m[1] + '". Fine if your workspace has it.'); } else if (keys && !keys.has(k) && !/^(chapter|act|home|story|decision)\./.test(k)) W('"' + k + '" is not a text the starter workspace knows. It will be stored, but may not be shown anywhere.'); });
    (j.records || []).forEach((r, i) => { const n = 'Beat ' + (r.id || '#' + (i + 1)); if (!r.id || !/^[\w-]{2,60}$/.test(r.id)) B(n + ' needs an id of letters, digits and hyphens.'); if (!r.title) B(n + ' has no title.'); if (!r.biome || r.level == null || r.level === '') B(n + ' needs biome (the chapter id) and level (1, 2, 4, Boss or Special).'); else if (order && !order.has(r.biome + '-' + r.level)) W(n + ': the starter structure has no level "' + r.biome + '-' + r.level + '". Fine if your workspace has it.'); Object.keys(r).forEach(f => { if (f !== 'id' && !REC_FIELDS.includes(f)) W(n + ': the field "' + f + '" is ignored.'); }); });
    if (!Object.keys(j.contentSnapshot || {}).length && !(j.records || []).length) B('The file has neither texts nor beats.');
  } else B('This is not a kind of file the workspace imports. See docs/FILE-FORMATS.md.');
  return { kind, bad, warn };
}
const files = process.argv.slice(2); if (!files.length) { console.log('Usage: npm run validate -- path/to/file.json'); process.exit(1); }
let failed = 0;
for (const f of files) { const r = check(f); console.log('\n' + path.basename(f) + '  (' + r.kind + ')'); r.bad.slice(0, 40).forEach(m => console.log('  ✗ ' + m)); r.warn.slice(0, 40).forEach(m => console.log('  ! ' + m)); if (r.bad.length > 40 || r.warn.length > 40) console.log('  ... and more of the same.'); console.log(r.bad.length ? '  Not ready to import: ' + r.bad.length + ' to fix.' : '  ✓ Ready to import' + (r.warn.length ? ', with ' + r.warn.length + ' to look at.' : '.')); if (r.bad.length) failed++; }
process.exit(failed ? 1 : 0);
