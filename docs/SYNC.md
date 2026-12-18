# The sync helper (optional)

The workspace works on its own. The sync helper is a small Google Apps Script that runs every ten minutes and adds the things a web page cannot do by itself:

- post new comments and questions to **Slack** (only if you give it a webhook)
- **Add from Drive** in the Media hub
- move uploaded video originals from Firebase Storage to **Google Drive**, which keeps the storage bill low
- add a whole **Drive folder of playtest recordings** at once
- write a **backup** of the whole workspace to Drive every third day
- write a daily **snapshot** that makes pages load faster as the workspace grows
- let everyone in a **Google group** in as editor

It runs as the person who installs it. That person must be an owner of the Firebase project.

## Install

1. Go to [script.google.com](https://script.google.com) and create a new project. Name it, for example, "Lantern sync".
2. Replace the contents of `Code.gs` with `sync/Code.gs` from this repository.
3. In Project Settings, tick **Show "appsscript.json" manifest file in editor**. Open `appsscript.json` and replace its contents with `sync/appsscript.json`.
4. In Project Settings, under **Google Cloud Platform (GCP) Project**, change the project to your Firebase project. You need the project **number**, shown in the Firebase console under Project settings. If Google asks you to configure an OAuth consent screen first, do that in the Google Cloud console for the project (user type Internal is enough), then try again.
5. In the Google Cloud console for that project, enable the **Google Drive API**. If you will use a partner group, enable the **Admin SDK API** too.
6. In Project Settings, under **Script properties**, add `FIREBASE_PROJECT` with your Firebase project id. Add any of the optional ones below.
7. Back in the editor, choose the function `install` and press Run. Approve the permissions.

`install` starts the ten-minute timer. Run `status` at any time to see how the last run went.

## Settings

| Script property | Meaning |
|---|---|
| `FIREBASE_PROJECT` | Required. Your Firebase project id. |
| `STORAGE_BUCKET` | Only if your bucket is not `<project>.firebasestorage.app` |
| `STUDIO_DOMAIN` | Your sign-in domain. Used by the group sync to tell your own people from partners. |
| `DRIVE_FOLDER` | Name of the Drive folder for media and backups. Default `Lantern workspace`. |
| `SLACK_WEBHOOK` | A Slack incoming webhook. Leave it out to keep Slack off. |
| `SLACK_WEBHOOK_DESIGN` | Optional. A separate channel for comments made in Design. |
| `SLACK_WEBHOOK_MARKETING` | Optional. A separate channel for Marketing and Media. |
| `PARTNER_GROUP` | Optional. A Google group address. Its members outside your domain are added as editors, and removed when they leave the group. Needs a Google Workspace admin. |
| `KEEP_ORIGINALS_IN_STORAGE` | Set to `yes` to leave video originals in Firebase Storage |

## Slack

Slack is off by default, in two places, and both must be turned on:

1. Create an incoming webhook in Slack for the channel you want, and paste its address as the script property `SLACK_WEBHOOK`.
2. Set `"slack": true` in `studio.config.json` and run `npm run deploy`. The workspace then queues new comments and questions, and shows "Posted to Slack" where that is true.

With `slack` set to `false`, the workspace queues nothing and never mentions Slack. Treat that address as a password: it lives only in the script properties, never in the repository.

## What it does not do

- It never deletes content from the workspace.
- It never changes a file that someone linked from Drive. "Add from Drive" makes a copy.
- Pictures stay in Firebase Storage. Only video originals are moved to Drive.
