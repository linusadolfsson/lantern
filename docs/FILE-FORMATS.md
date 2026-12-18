# The files the workspace imports

Three kinds of file can be imported under **Settings**. All are JSON. Check any of them with:

```
npm run validate -- path/to/file.json
```

Working examples are in `docs/examples/` and `starter/`.

## 1. Texts and story beats

Changes texts that already exist in Narrative and adds story beats. The earlier text is kept as the original and every change goes into the history. It must **not** have a `schema` field.

```json
{
  "contentSnapshot": {
    "chapter.world2.name": "The Clockworks",
    "level.world2-1.title": "The first gear",
    "level.world2-1.meaning": "Light now has to be carried.",
    "level.world2-1.flow": "A lift puzzle with one moving platform.",
    "level.world2-1.player": "Carry, place, time."
  },
  "records": [
    { "id": "beat-clock-1", "biome": "world2", "level": "1", "type": "story",
      "title": "The lamp is too heavy",
      "description": "Wren has to put the lamp down to climb, and looks back at it.",
      "confidence": "provisional", "delivery": "In-game", "dependencies": "",
      "status": "To define", "owner": "", "next": "", "question": "" }
  ]
}
```

**Text keys**

| Key | What it is |
|---|---|
| `level.<level>.title` | The level's name |
| `level.<level>.meaning` | What the level means in the story |
| `level.<level>.flow` | What happens, in order |
| `level.<level>.player` | What the player does and learns |
| `chapter.<chapter>.name`, `chapter.<chapter>.theme` | A world's name and its theme |
| `act.<act>.arc`, `act.<act>.desc` | An act's name and a line about it |
| `home.title`, `home.intro` | The heading and introduction of the Narrative start page |

A level key is the chapter id, a hyphen, and the level: `world1-1`, `world1-2`, `world1-Boss`, `intro-Special`. The number in a key is only an id and does not have to match the label: in the starter structure the third level of a world has the key ending in `-4` and is shown as "Level 3". Always take the keys of your own workspace from the address of each level page, after `#/level/`.

**Story beats** (`records`)

| Field | Meaning |
|---|---|
| `id` | Your own id: letters, digits, hyphens. Importing the same id again updates the beat. |
| `biome`, `level` | The chapter id, and `1`, `2`, `4`, `Boss` or `Special` |
| `type` | `story` for something that happens in the story, `gameplay` for a gameplay event, `environment` for something the place shows |
| `title`, `description` | The beat itself |
| `confidence` | `confirmed`, `provisional` or `placeholder` |
| `delivery` | How it reaches the player: `In-game`, `Environment`, `Playable`, `Cinematic (pre-rendered)`, `In-game cutscene` or `Signpost only` |
| `status` | `To define`, `In progress`, `For review` or `Approved` |
| `owner`, `next`, `dependencies`, `question` | Production notes. Empty strings are fine. |

## 2. Design pages

Adds pages to Design. A page whose id already exists is left alone, so the file can be imported again after you add to it.

```json
{
  "schema": "workspace-design-base-1",
  "captured": "2026-01-01",
  "sources": {},
  "sourceText": {},
  "topics": [
    { "id": "lamp-carrying", "title": "Carrying the lamp", "category": "abilities", "order": 500,
      "designStatus": "draft", "implStatus": "not_assessed",
      "blocks": [ { "t": "h", "k": "d.lamp-carrying.h0" }, { "t": "p", "k": "d.lamp-carrying.0" } ],
      "sources": [], "imported": true, "jira": [], "owner": "" }
  ],
  "content": {
    "d.lamp-carrying.h0": "What it is",
    "d.lamp-carrying.0": "The player can pick up one lamp and carry it. While carrying, they cannot climb."
  },
  "questions": [
    { "id": "q-lamp-throw", "target": "dtopic:lamp-carrying", "for": "",
      "text": "The notes do not say whether the lamp can be thrown. Can it?" }
  ]
}
```

| Field | Meaning |
|---|---|
| `id` | Lower-case letters, digits and hyphens. It becomes the page's address. |
| `category` | The chapter of the design document: `overview`, `loop`, `characters`, `abilities`, `infection` (world systems), `levels`, `enemies`, `sanctuary` (home and progression), `health`, `narrative`, `presentation`, `pipelines` |
| `order` | A number. Pages in a chapter are sorted by it. |
| `designStatus` | `draft`, `in_review`, `agreed` (shown as Current), `reference` or `superseded`. Use `draft` for imported pages. |
| `implStatus` | `not_assessed` unless you know |
| `blocks` | The page, top to bottom. `h` is a heading, `p` is a paragraph. Each points at a text in `content` by its key. |
| `content` | The texts, as plain strings. Use the keys `d.<page id>.h0`, `d.<page id>.0`, and so on. |
| `questions` | Open questions. `target` is `dtopic:<page id>`. They appear under Together, Open questions. |

## 3. The story structure

Creates the acts, worlds and levels in an **empty** workspace. You rarely write this by hand: edit the plan at the top of `tools/make-starter.js` and run `npm run starter`, or add worlds under Settings in a workspace that is already running. `starter/base.json` is the reference.
