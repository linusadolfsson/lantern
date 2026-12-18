#!/usr/bin/env node
/* Writes starter/base.json: an empty story structure to import on the first day.
   Edit the plan below to fit your game, run "npm run starter", then import the file under Settings in the workspace.
   A world has three levels and a boss. Ids are internal and never shown; names are edited in the workspace afterwards. */
const fs = require('fs'), path = require('path');
const plan = {
  acts: [
    { id: 'a1', name: 'Setting out', chapters: ['intro', 'sanctuary', 'world1'] },
    { id: 'a2', name: 'The road', chapters: ['world2'] },
    { id: 'a3', name: 'The end', chapters: ['finale'] }
  ],
  chapters: {
    intro: { kind: 'special', name: 'Opening' },
    sanctuary: { kind: 'special', name: 'Home' },      /* keep this id: it is the place the player returns to between levels */
    world1: { kind: 'biome', name: 'First world' },
    world2: { kind: 'biome', name: 'Second world' },
    finale: { kind: 'single', name: 'Finale' }
  }
};
const levelsOf = (id, c) => c.kind === 'biome' ? ['1', '2', '4', 'Boss'].map(n => id + '-' + n) : c.kind === 'single' ? [id + '-1'] : [id + '-Special'];
const seed = v => ({ value: v, original: v, updatedBy: 'seed', updatedAt: 1 });
const structure = { acts: plan.acts.map(a => ({ id: a.id, chapters: a.chapters })), chapters: {}, order: [], returnsAfter: [], rootCavernAfter: '', storyTitles: { story: 'The story' }, storyIntros: { story: 'The whole story in prose, for the team.' }, levelLabels: {} };
const content = { 'home.kicker': seed('Narrative'), 'home.title': seed('The story of the game'), 'home.intro': seed('Every level, what it means and how it plays. Start by renaming the worlds and levels.'), 'story.h.0': seed('Beginning'), 'story.0': seed('Write the story here.') }, stages = {};
plan.acts.forEach(a => { content['act.' + a.id + '.arc'] = seed(a.name); content['act.' + a.id + '.desc'] = seed(''); });
plan.acts.forEach(a => a.chapters.forEach(id => {
  const c = plan.chapters[id], levels = levelsOf(id, c);
  structure.chapters[id] = { kind: c.kind, levels }; structure.order.push(...levels);
  if (c.kind !== 'special') structure.returnsAfter.push(...levels);
  if (c.kind === 'biome') structure.levelLabels[id + '-4'] = 'Level 3';
  if (c.kind === 'single') structure.levelLabels[id + '-1'] = 'Level';
  content['chapter.' + id + '.name'] = seed(c.name); content['chapter.' + id + '.theme'] = seed('');
  levels.forEach(k => {
    ['title', 'meaning', 'flow', 'player'].forEach(f => { content['level.' + k + '.' + f] = seed(f === 'title' ? 'Untitled' : ''); });
    stages[k] = { intensity: { overall: 0, n: 0, g: 0, overallNote: '', nDriver: '', gDriver: '' }, notes: { status: 'To define', owner: '', next: '', dependencies: '', question: '', confidence: 'provisional' } };
  });
}));
const base = { schema: 'workspace-base-1', sourceDate: new Date().toISOString().slice(0, 10), structure, baseline: [], content, stages, records: [], decisions: {}, shots: {}, members: {},
  docs: { story: { title: 'The story', intro: 'The whole story in prose, for the team.', kind: 'prose', order: 1, blocks: [{ t: 'h', k: 'story.h.0' }, { t: 'p', k: 'story.0' }] } } };
const out = path.join(__dirname, '..', 'starter', 'base.json'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(base, null, 1));
console.log('Wrote starter/base.json: ' + structure.order.length + ' levels in ' + Object.keys(structure.chapters).length + ' chapters.');

/* ---------- Design: a recommended set of pages, each with the questions it should answer ----------
   Categories are the chapters of the design document. Edit the list, run "npm run starter", and import
   starter/design-base.json under Settings. Pages that already exist are never overwritten. */
const design = [
  ['overview', 'vision', 'Vision and pillars', ['The game in two sentences', 'Say what the player does and why it feels good. If it takes more than two sentences, it is not clear yet.'], ['Pillars', 'Three to five rules every feature must serve. A good pillar lets you say no to an idea.'], ['What the game is not', 'The nearby games you are not making. This saves more arguments than the pillars do.']],
  ['overview', 'audience', 'Audience and platforms', ['Who it is for', 'One or two real kinds of player, and what they played last.'], ['Platforms and targets', 'Each platform, its frame rate and resolution target, and what input it must support.'], ['Length and price', 'Expected playtime for a first run, and the price point you are designing towards.']],
  ['loop', 'core-loop', 'Core loop', ['Second to second', 'What the hands are doing.'], ['Minute to minute', 'What a single challenge looks like from start to reward.'], ['Hour to hour', 'What changes across a session: new abilities, new places, rising stakes.']],
  ['loop', 'structure', 'Campaign structure', ['How the game is divided', 'Acts, worlds and levels, and what marks the border between them. Narrative holds the detail; this page holds the rule.'], ['Pacing', 'Where the game is intense, where it rests, and how often something new is introduced.']],
  ['characters', 'char-player1', 'Player 1', ['Who they are', 'Name, role and what they want.'], ['What they can do', 'Their moves at the start of the game, and what they gain.'], ['How they feel to control', 'Weight, speed and responsiveness, in plain words.']],
  ['characters', 'char-player2', 'Player 2', ['Who they are', 'Leave this page empty, or delete it, if the game is for one player.'], ['What they can do', 'What the second player does that the first cannot.'], ['Playing alone', 'What happens to this character when only one person plays.']],
  ['abilities', 'movement', 'Movement', ['The basic moves', 'Run, jump and whatever else is always available.'], ['Rules', 'What always happens and what never happens. Write numbers once they exist.']],
  ['infection', 'world-rules', 'World rules', ['The systems the world runs on', 'Hazards, physics, day and night, anything that behaves the same everywhere.'], ['What the player can change', 'What reacts to the player, and what stays changed.']],
  ['levels', 'worlds', 'Worlds overview', ['The worlds in order', 'One line each: mood, the mechanic it introduces, and why it comes where it does.'], ['What every level needs', 'The checklist a level must pass before it counts as designed.']],
  ['enemies', 'enemy-rules', 'Enemy design rules', ['What an enemy is for', 'Each enemy should teach or test one thing.'], ['Shared behavior', 'How enemies notice the player, how they take damage, and how they are removed.']],
  ['sanctuary', 'home', 'Home and progression', ['The place the player returns to', 'What it is, how it changes, and why the player wants to come back.'], ['Rewards', 'What the player collects or unlocks, and what each is worth.']],
  ['health', 'health', 'Health and checkpoints', ['Health', 'How much, how it is lost and how it comes back.'], ['Failing', 'What the player loses on failure, and where they restart.']],
  ['health', 'saving', 'Saving and replay', ['Saving', 'When the game saves and what it remembers.'], ['Replay', 'What can be played again, and what changes the second time.']],
  ['narrative', 'story-summary', 'Story summary', ['The story in one paragraph', 'Narrative holds the full story. This page is the version every discipline should know.'], ['How the story is told', 'Cutscenes, environment, dialogue, or none of them.']],
  ['presentation', 'art-direction', 'Art direction', ['The look in three words', 'And one picture that proves it.'], ['Rules', 'Shapes, color, scale and what is never shown.']],
  ['presentation', 'audio-direction', 'Audio direction', ['Music', 'When there is music, when there is not, and what it is for.'], ['Sound', 'What the player must always be able to hear.']],
  ['presentation', 'ui', 'UI and HUD', ['What is on screen during play', 'And what is deliberately left off.'], ['Menus', 'The screens that exist and how they connect. The flowcharts hold the detail.']],
  ['presentation', 'accessibility', 'Accessibility', ['What every player can change', 'Controls, text size, color, difficulty, subtitles.'], ['What we test for', 'The checks made before each milestone.']],
  ['pipelines', 'level-pipeline', 'How a level is made', ['From idea to shipped', 'The steps a level goes through, who owns each one, and what done means at each step.']]
];
const dTopics = [], dContent = { 'ui.dhome.kicker': 'Game design document', 'ui.dhome.title': 'How the game plays', 'ui.dhome.lede': 'The main place for how the game plays and how it is built. Story and levels live in Narrative.' };
design.forEach(([category, id, title, ...sections], n) => {
  const blocks = [];
  sections.forEach(([h, p], i) => { const hk = 'd.' + id + '.h' + i, pk = 'd.' + id + '.' + i; dContent[hk] = h; dContent[pk] = p; blocks.push({ t: 'h', k: hk }, { t: 'p', k: pk }); });
  dTopics.push({ id, title, category, order: (n + 1) * 10, designStatus: 'draft', implStatus: 'not_assessed', blocks, sources: [], imported: false, jira: [], owner: '' });
});
const dOut = path.join(__dirname, '..', 'starter', 'design-base.json');
fs.writeFileSync(dOut, JSON.stringify({ schema: 'workspace-design-base-1', captured: new Date().toISOString().slice(0, 10), sources: {}, sourceText: {}, topics: dTopics, content: dContent, questions: [] }, null, 1));
console.log('Wrote starter/design-base.json: ' + dTopics.length + ' pages.');
