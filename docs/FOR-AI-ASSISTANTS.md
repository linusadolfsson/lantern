# Notes for an AI assistant helping someone set up or change Lantern

Read this before you act.

If you are the person and not the assistant: Lantern was built together with Claude, and we recommend Claude with the Fable model for setting it up and changing it. The code is one large file, and a model that can hold all of it in view at once makes far fewer mistakes with it. Open this folder in Claude, ask it to read this page, and tell it what you want.

## Setting up

The person should run `npm start` themselves in a terminal: it is interactive, opens a browser for sign-in, and asks for choices that are theirs to make. Your part is to explain what each step is for, read any error with them, and run `npm run check` to see what is missing.

Things only the person can do, so ask them and wait:

- signing in (`firebase login`) and approving any permission prompt
- choosing or creating the Firebase project, and switching on Google sign-in in the console
- upgrading the project to the Blaze plan
- creating a Slack webhook

Things you can do: fill in or correct `studio.config.json` from what they tell you, run `npm run build` and `npm run check`, and read `tools/init.js` and `tools/go.js` to see exactly what a step does when it fails.

Never put a Slack webhook, a password or a private key into any file in this repository. Slack webhooks belong in the Apps Script properties described in `docs/SYNC.md`.

## Importing the studio's own documents

Follow `docs/IMPORTING.md`. The formats are in `docs/FILE-FORMATS.md`, and `npm run validate -- file.json` checks a file before it is imported. Never invent content: what the documents do not say becomes an open question in the file, not a guess. The person imports the files under Settings; you do not write to their database.

## Changing things

- Edit files under `src/`, never under `site/`. `site/` is rebuilt from `src/` on every deploy.
- Text in `src/` uses placeholders such as `{{STUDIO}}`, `{{GAME}}`, `{{PARTNER}}`, `{{HOME}}` and `{{DOMAIN}}`. Keep using them where the studio, game or partner is named. `setup.js` has the full list and fails the build on an unknown one.
- After a change, run `npm run build`, then `node --check` on a copy of `site/public/app.js` saved with the extension `.mjs`. The file is an ES module.
- Who may read or write is decided in `src/firestore.rules` and `src/storage.rules`. A new collection needs a rule there, or the page will get "permission denied".
- Content lives in the database, not in the code. Do not hard-code names of characters, places or levels in `app.js`.
- The story structure and the Design pages are created by importing `starter/base.json` and `starter/design-base.json`. Generate both with `npm run starter` after editing the lists in `tools/make-starter.js`.
- Slack texts and the Slack queue are behind the constant `SLACK_ON`, set from `slack` in the settings. Anything new that mentions or posts to Slack must check it, and must queue through `slackQ`.

## Checking your work

Run `npm test` after every change to `src/` or `sync/`. It opens every page in a real browser against an in-memory database and fails on any error, then runs the sync helper against stand-ins. It does not cover the Firebase access rules or the setup tools, so a change to `src/firestore.rules` still has to be tried on the live site with a second account. If you add a page, add its address to the list of routes in `test/browser.test.js`.
