# Prompt: move the story and the levels into the workspace

Paste everything below the line into your assistant, after opening this folder in it and giving it access to your documents. Replace the parts in capitals.

---

I want to move our story and level documentation into our Lantern workspace. The documents are here: WHERE THEY ARE.

The levels in our workspace have these keys: PASTE THE LIST. (Open the workspace, go to Journey, and copy the part after `#/level/` from each level's address. If you have not changed the starter structure, say so and use the keys in `starter/base.json`.)

Do this:

1. Read `docs/FILE-FORMATS.md` in this folder first.
2. Read all of my documents before writing anything. Tell me which of our levels you found material for and which you did not, and wait for my answer.
3. Write one file, `import/my-story.json`, in the "Texts and story beats" format.
   - For each level: `title`, `meaning` (what it means in the story), `flow` (what happens, in order) and `player` (what the player does and learns). Two to four sentences each.
   - For each world and act: its name and theme.
   - For each distinct story moment: one beat in `records`, with a stable id of your own, placed on the right level.
4. Follow these rules without exception:
   - Never invent. If we have no text for a field, leave that key out of the file. An empty field in the workspace is correct; a made-up one is not.
   - Keep our names and terms exactly as written.
   - Mark every beat `"confidence": "provisional"` unless the document says it is final.
   - Where the documents disagree, put the disagreement in the beat's `question` field instead of choosing.
5. Run `npm run validate -- import/my-story.json` and fix the file until it says "Ready to import".
6. Finish by telling me: which levels are now covered, which are still empty, and what contradictions you found.

Do not import anything yourself. I will import the file under Settings.
