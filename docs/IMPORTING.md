# Bringing in what you already have

Most studios do not start from nothing. There is a design document in Google Drive, a story outline in a slide deck, level notes in a spreadsheet. This guide moves that material into the workspace with the help of an AI assistant, so the workspace is useful on day one.

You do not copy and paste. The assistant reads your documents and writes two files. You check them, import them, and review the result.

## What you need

- A workspace that is set up ([SETUP.md](SETUP.md)).
- Your documents where the assistant can read them: connected Google Drive, or exported to a folder as PDF, Word or text.
- An AI assistant that can read files and run commands in this folder. We recommend Claude with the Fable model, because the material is large and it has to keep all of it in view at once.

## The four steps

### 1. Decide what goes where

| You have | It becomes | In the workspace |
|---|---|---|
| Story outline, level list, level descriptions | Texts on each level, and story beats | Narrative |
| Game design document, feature specs, rules | Design pages, one per question | Design |
| Things nobody has decided | Open questions | Together, Open questions |
| Risks, known bugs, playtest notes | Entered by hand, they are few | Production |
| Pictures and video | Uploaded or added from Drive | Media |

If your game has other worlds and levels than the starter structure, add them first under **Settings**, Story structure, so the levels exist before texts are imported into them.

### 2. Give the assistant the job

Open this folder in your assistant, point it at your documents, and paste one of the ready prompts:

- **[prompts/import-design.md](prompts/import-design.md)** for the design document
- **[prompts/import-story.md](prompts/import-story.md)** for the story and the levels

Each prompt tells the assistant to read [FILE-FORMATS.md](FILE-FORMATS.md), write a file into a folder called `import/`, and check it with `npm run validate` until it passes.

The prompts hold the assistant to three rules that matter:

1. **Nothing is invented.** Every sentence must come from your documents.
2. **Gaps become questions.** Where your documents are silent or disagree with each other, the assistant writes an open question instead of guessing. Those questions show up in the workspace, where your team answers them.
3. **Your words are kept.** Names, terms and numbers are copied exactly.

### 3. Check and import

```
npm run validate -- import/my-design.json import/my-story.json
```

When both say "Ready to import", open the workspace, go to **Settings**, and choose each file under **Import**. Tick "Check only" first if you want to see what a design file would add without writing anything.

Importing is safe to repeat:

- A design file only adds pages that do not exist yet. It never overwrites a page.
- A story file changes texts, keeps the earlier text as the original, and records every change in the history.

### 4. Review together

- **Recent changes** shows everything the import touched.
- **Open questions** lists what the assistant could not find an answer to. This list is the most valuable thing the import produces: it is everything your documents never decided.
- Each design page starts as a draft. Mark a page current when the team agrees with it.

## See one done

[examples/](examples/README.md) has a small import from start to finish: the messy notes that went in and the two files that came out. Both files can be imported into a new workspace to try the last two steps.

## Doing it in rounds

Do not try to move everything at once. A good first round is the vision, the core loop and the first world. Look at the result with the team, adjust the prompt if the pages are too long or too short, then do the rest.

## Keeping Drive and the workspace apart

After the import, the workspace is where the text lives. Editing the old document will not change the workspace, and the other way round. Decide that with the team on the day you import, and put a line at the top of the old document saying where it moved.
