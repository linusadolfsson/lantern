# Prompt: move a design document into the workspace

Paste everything below the line into your assistant, after opening this folder in it and giving it access to your documents. Replace the part in capitals.

---

I want to move our game design documentation into our Lantern workspace. The documents are here: WHERE THEY ARE (a Drive folder, or a folder of files).

Do this:

1. Read `docs/FILE-FORMATS.md` and `docs/DESIGN-STRUCTURE.md` in this folder first. Then read `starter/design-base.json` to see which pages the workspace already has.
2. Read all of my documents before writing anything. Tell me in a few lines what you found and which pages you plan to make, and wait for my answer.
3. Write one file, `import/my-design.json`, in the "Design pages" format.
   - One page per question a teammate would ask. Split long sections. A page should rarely be longer than a screen.
   - Use the chapter that fits (`category`). Do not reuse the ids of the starter pages; give each page a new id.
   - Use short headings and plain paragraphs.
4. Follow these rules without exception:
   - Never invent. Every sentence must come from my documents. Keep our names, terms and numbers exactly as written.
   - Where the documents are silent, vague or disagree with each other, do not choose. Add an entry to `questions`, aimed at the page it concerns, that states what is unclear and which documents disagree.
   - Leave out anything that is about the story of individual levels. That belongs to Narrative.
   - Mark every page `"designStatus": "draft"`.
5. Run `npm run validate -- import/my-design.json` and fix the file until it says "Ready to import".
6. Finish by telling me: how many pages and questions you made, which parts of my documents you left out and why, and the five questions you think matter most.

Do not import anything yourself. I will import the file under Settings.
