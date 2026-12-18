# Lantern

A shared workspace for a game team and the people it works with. One private website where the story, the design, production, marketing, media and playtests live together, so nobody has to ask where the latest version is.

**[Try the demo](https://linusadolfsosn.github.io/lantern/)**: the real workspace with an example game, running in your browser. Nothing to install, nothing is saved. Use "See it as" at the bottom to look at it as a studio admin, a publisher or a guest.

![A walk through the workspace](docs/images/tour.gif)

![The start page of a workspace](docs/images/start.jpg)

## What you need

- A Google account at your studio's own domain (for example `you@yourstudio.com`)
- [Node.js](https://nodejs.org) 20 or newer
- Fifteen minutes

That is all. It runs on Firebase's free plan for a small team, and you do not need to know Firebase.

## Three steps

1. **Download** this repository and unpack it.
2. **Double-click** `start.bat` on Windows or `start.command` on Mac. It asks a few questions, sets up Firebase for you and puts your workspace online.
3. **Open** the address it prints, sign in, and press **Set up the workspace**.

![The first page of an empty workspace](docs/images/setup.jpg)

Stuck? Run `npm run check` in the folder. It says what is missing in plain words. The full walk-through is in [docs/SETUP.md](docs/SETUP.md).

## Then make it yours

| You want to | Read |
|---|---|
| Move your existing design document and story in, with the help of AI | [docs/IMPORTING.md](docs/IMPORTING.md) |
| Understand the design pages you start with | [docs/DESIGN-STRUCTURE.md](docs/DESIGN-STRUCTURE.md) |
| Change colors, logo, icon and structure | [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md) |
| Add Slack, Google Drive and backups | [docs/SYNC.md](docs/SYNC.md) |
| Upload video and pictures | `npm start -- --video` |
| Change the code | [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) |

**Working with AI.** Lantern was built together with Claude, and we recommend Claude with the Fable model for setting it up, importing your documents and changing it. Open this folder in Claude and point it at [docs/FOR-AI-ASSISTANTS.md](docs/FOR-AI-ASSISTANTS.md).

> **Status: early.** The kit is new. Expect rough edges, and see [Known limits](#known-limits).

| | |
|---|---|
| ![A level page](docs/images/level.jpg) | ![The whole game in order](docs/images/journey.jpg) |
| ![A design page](docs/images/design-page.jpg) | ![Keyboard and controller scheme](docs/images/keyboard.jpg) |

## What you get

| Part | What it is for |
|---|---|
| **Narrative** | The story level by level: what each level means, how it plays, intensity curves, story beats, prose documents, open decisions |
| **Design** | The design document as linked pages, with decisions and questions, flowcharts, and a controller and keyboard scheme |
| **Production** | Scope, risks, known issues, pipelines, and playtests sorted into sessions |
| **Marketing** | Store page mockups, title and key art proposals, press kit, brand rules |
| **Media** | Pictures and video with an in-page player, ratings, comments, spoiler and "do not share" marks |
| **Together** | Open questions, recent changes and all comments, across every part |

Everyone signs in with Google. People at your own domain are admins. Partners (a publisher, contractors) are added by email as editors, commenters or viewers.

## What it costs to run

Lantern runs on Firebase. The website, the database and sign-in fit in Firebase's free plan for a small team. Video upload and conversion need the pay-as-you-go plan, which for a team of ten usually stays at a few dollars a month. Originals can be moved to Google Drive automatically to keep that low.

## How it is built

- One static page (`src/public`), plain JavaScript, no build tools beyond a small script that fills in your settings.
- Firebase Authentication, Firestore, Storage and Hosting. Access is enforced by the rules in `src/firestore.rules` and `src/storage.rules`, not by the page.
- One Cloud Function (`src/functions`) that makes a light, playable copy of each uploaded video.
- An optional Google Apps Script (`sync/`) for Slack, Drive and backups.
- Three small tools in `tools/`: the guided setup, a checker, and a generator for the starter content.

More in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## Tests

`npm test` checks the rules for changing the story structure, runs every step of the sync helper against stand-ins for Google's services, and then builds the site and runs it in a real browser against an in-memory database: the empty workspace, the Set up button, the tour, every page, editing, adding a risk and a playtest, the keyboard, reshaping the structure, importing files and removing the example game. It needs Playwright and Chrome:

```
npm install --no-save playwright
npx playwright install chrome
npm test
```

## Known limits

- **The structure is yours to shape** (acts or none, any number of chapters and levels), **but the words are fixed:** the workspace says "level", "boss" and "act". A game that thinks in missions or episodes has to live with that or change the labels in the code.
- **The page templates in Design** (enemy, boss, ability, mechanic, pipeline) suit action and platform games best. Other genres will want their own.
- **Some pages for separate tools are still in the code but not in the menus,** because the tools themselves are not part of the kit. See Good additions below.
- **The access rules are the ones from the original site, unchanged apart from names,** but the tests here do not exercise them. If you change `src/firestore.rules`, try the change with a second account.
- **The code is one large file.** It works, and it is commented, but it grew feature by feature. Read [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) before changing it.
- **No support is promised.** If something is broken, open an issue in this repository and describe what you did and what `npm run check` says. Someone may answer; nobody has to. Fixes are welcome as pull requests.

## Good additions

Things the original workspace had as separate tools, which are not included here and are worth building for your own game:

- **A key art tool:** compose a picture from your own scenes and characters, add the title, and check it against the store formats before anyone paints the final.
- **A trailer mockup tool:** cut rough versions of the announcement trailer from placeholder scenes, publish them to the team, vote and comment. It settles what footage you need long before you can capture it.
- **A simulator for your home or hub,** if the game has one that grows.

The Marketing part already has places for the results: store page mockups, shared pictures and published proposals.

## License

MIT. See [LICENSE](LICENSE) and [THIRD-PARTY.md](THIRD-PARTY.md).
