# An import, start to finish

A small worked example of [IMPORTING.md](../IMPORTING.md): one messy document in, two files out.

| File | What it is |
|---|---|
| [studio-notes.md](studio-notes.md) | The source: meeting notes, the way they were written |
| [my-story.json](my-story.json) | What the assistant made of the story parts: a chapter name, four texts on one level, one story beat |
| [my-design.json](my-design.json) | What it made of the design parts: one design page, and one open question |

Three things to notice:

1. **Nothing was invented.** Every sentence in the two files is in the notes.
2. **The gap became a question.** The notes never say whether the lamp can be thrown, so the design file asks it. It shows up under Open questions after the import.
3. **The words were kept.** "The Clockworks" and "The first gear" are spelled as the studio spelled them.

Try it yourself. Both files are ready to import into a workspace that still has the starter structure:

```
npm run validate -- docs/examples/my-design.json docs/examples/my-story.json
```

Then open **Settings** in the workspace and choose each file under **Import**. To see how the assistant gets there, give it `studio-notes.md` and the prompts in [../prompts](../prompts).
