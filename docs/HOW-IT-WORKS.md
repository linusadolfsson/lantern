# How Lantern works

## The pieces

```
studio.config.json  ->  setup.js  ->  site/            (built, not in the repository)
src/public/index.html   the page shell and all styles
src/public/app.js       the whole application
src/firestore.rules     who may read and write what in the database
src/storage.rules       who may upload and read files
src/functions/index.js  makes a 720p copy and a still of each uploaded clip
sync/Code.gs            optional helper for Slack, Drive and backups
starter/                the story structure, the design pages and the example game that the Set up button adds
tools/init.js           the guided setup: asks, calls the Firebase tools, writes studio.config.json
tools/check.js          checks settings, database, sign-in and the live site
tools/go.js             npm start: init if needed, check, build, deploy
tools/make-starter.js   regenerates the starter files from a plan you can edit
test/                   the browser, structure and sync tests, with stand-ins for Firebase and Google
```

`setup.js` copies `src/` to `site/` and replaces placeholders such as `{{STUDIO}}` and `{{DOMAIN}}` with your settings. That is the whole build. There is no bundler and no framework.

## The demo

`npm run demo` builds a copy of the site in `demo/` where the Firebase libraries are replaced by the stand-ins from `test/mock/` and the database starts filled with the example game. It is a folder of static files. The workflow in `.github/workflows/demo.yml` publishes it to GitHub Pages on every push to `main`, once Pages is set to "GitHub Actions" in the repository settings.

## Access

Access is decided by the rules, not by the page:

- A signed-in, verified Google account at your domain is an **admin**.
- Anyone else needs a document in `/members` with a role: **editor**, **commenter** or **viewer**.
- Everyone else can read nothing.

If you change who should be able to do something, change `src/firestore.rules`. The page only hides buttons.

## Where content lives

All content is in Firestore. The most important collections:

| Collection | Holds |
|---|---|
| `meta` | The story structure (acts, chapters, levels) |
| `content` | Every editable text, one document per text, keyed like `level.world1-1.title` |
| `stages`, `records`, `decisions`, `docs` | Narrative: level notes and intensity, story beats, decisions, prose documents |
| `dtopics`, `ddecisions`, `dsources` | Design pages, design decisions and their sources |
| `risks`, `issues` | Production |
| `playtests`, `ptnotes`, `ptquestions`, `ptimport` | Playtests |
| `hubvideo`, `hubflags`, `hubRequests` | Media hub |
| `comments`, `revisions` | Comments and questions, and a permanent record of every change |
| `members` | People outside your domain and their roles |
| `outbox` | Messages waiting for the sync helper to post to Slack |

Every edit writes a document to `revisions`, so nothing is lost when a text is changed.

## Media

1. Someone drops a file in the Media hub. The browser uploads it to Storage under `hubup/` and creates a document in `hubvideo` with state `uploading`.
2. The Cloud Function sees the new file, makes a 720p MP4 and a still under `hubprev/`, and sets the state to `ready`.
3. If the sync helper is installed, it later moves the video original to Drive and the function removes it from Storage.

Playtest recordings are not copied anywhere. They stay in Drive and are played from there.

## Reading the code

`app.js` is long and was grown feature by feature. Some things that help:

- `S` is the application state, filled by live listeners on the collections above.
- `route()` reads the address; `render()` redraws the page from `S`. Pages are functions that return HTML strings, for example `dPlaytestsHtml()`.
- `C('key')` reads an editable text from `content`; `T('key')` draws it as an editable field.
- `mayEdit()`, `canComment()` and `isAdmin()` mirror the roles in the rules.
- Clicks and form submits are handled by a few listeners on `document` that look at `data-` attributes.

Search for a visible label to find the code that draws it.
