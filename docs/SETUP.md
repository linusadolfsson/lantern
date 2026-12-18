# Setting up Lantern

One command takes you from nothing to a live workspace. It asks a few questions, does what it can for you, and tells you plainly when something needs your hand. Allow about fifteen minutes.

## Before you start

- A Google account at your studio's domain. Everyone who signs in with an address at that domain becomes an admin. Everyone else has to be invited.
- [Node.js](https://nodejs.org) 20 or newer.

That is all. You do not need to know Firebase.

## 1. Get the code

Download this repository as a ZIP and unpack it, or clone it.

## 2. Start

**Windows:** double-click `start.bat`.
**Mac:** double-click `start.command`. If the Mac refuses to open it ("permission" or "unidentified developer"), open Terminal, type `cd ` and drag the folder into the window, press Enter, then run `sh start.command`.
**Any terminal:** run `npm start` in the folder.

The setup then walks through these steps:

| Step | What happens | Your part |
|---|---|---|
| Firebase tools | Installed if they are missing | Say yes |
| Signing in | A browser window opens | Sign in with your studio account |
| Your studio and game | Names, your sign-in domain, who you work with | Type them |
| The project | You pick an existing Firebase project or create a new one | Choose, or type a name |
| Connecting | The site is registered in the project and its settings are fetched | Nothing |
| The database | You choose where it should be. It is created during the deploy. | Choose a region |
| Google sign-in | Has to be switched on in the browser. The right page opens by itself. | Two clicks |
| Checking | Everything is verified. Anything missing is listed with what to do. | Fix if asked |
| Deploying | The site and the access rules go live, the live site is checked, and it offers to open it | Nothing |

At the end it prints the address of your workspace, for example `https://your-project.web.app`.

## 3. Open it and press one button

1. Open the address and sign in with your studio account.
2. Press **Set up the workspace**. It adds a story structure and 19 design pages. Leave the box ticked to also get a small example game to look around in.
3. A short tour shows you the rest.

When you are done looking, **Settings** has a button that removes the example game and leaves your own work alone.

## 4. Invite people

Open the menu at your name and choose **Access**. Add people by email as editor, commenter or viewer. People at your own domain never need to be added.

## Later, when you want it

| You want | Do this |
|---|---|
| Upload video and pictures in the Media hub | `npm start -- --video`. Needs Firebase's pay-as-you-go plan. The command tells you what to click. |
| Slack, Add from Drive, backups | Install the sync helper: [SYNC.md](SYNC.md) |
| Your own colors, logo and icon | [CUSTOMIZE.md](CUSTOMIZE.md) |
| Other acts, chapters and levels than the starter has | **Settings**, Story structure, in the workspace. Add, remove and reorder freely. |
| To change a name or the domain | Edit `studio.config.json`, or run `npm run init`, then `npm start` |
| A new version of Lantern | Download it, keep your `studio.config.json`, run `npm start`. Your content is in the database and is not touched. |

## If something goes wrong

Run `npm run check`. It tests your settings, the database, sign-in and the live site, and says what is missing in plain words. Inside the workspace, **Settings** shows the same for everything that runs around it.

The most common problems:

- **"is not on the access list" when you sign in.** Your address is not at the domain you gave. Run `npm run init`, correct the domain, and `npm start`.
- **The sign-in window closes with an error.** Google sign-in is not switched on, or you use your own web address and it is not listed under Authentication, Settings, Authorized domains in the Firebase console.
- **The deploy of the video converter fails the first time.** Google needs a few minutes to set up its accounts. The command waits and tries once more by itself. If it still fails with a Cloud Build permission message, open IAM in the Google Cloud console and give the default compute service account (`<number>-compute@developer.gserviceaccount.com`) the roles Cloud Build Service Account, Storage Object Admin and Cloud Datastore User.
- **"Waiting for the database" right after the first deploy.** A new project refuses everyone for a few minutes while its access rules take effect. The page tries again by itself every fifteen seconds. If it is still waiting after ten minutes, run `npm run check`.
- **Nothing changes after a deploy.** Reload with the cache cleared.

## Doing it by hand

Everything the setup does can be done manually. Copy `studio.config.example.json` to `studio.config.json` and fill it in:

| Field | What to write |
|---|---|
| `studio`, `studioShort` | Your studio's name, and a short form for the corner of the page |
| `game` | The game's name or working title |
| `home` | What the place the player returns to between levels is called. `Home` is fine. |
| `domain` | Your sign-in domain, for example `mystudio.com`. Everyone at this domain is an admin. |
| `partner`, `partnerLong`, `partnerDomain` | The other party you work with. Used in labels such as "Question for". |
| `partnerGroup` | Optional. A Google group whose members should be let in. Needs the sync helper. |
| `siteUrl` | Optional. Your own address for the site, if you connect one. |
| `jiraBase`, `jiraKey` | Optional. For example `https://mystudio.atlassian.net/browse/` and `GAME`, so ticket numbers become links. |
| `dbLocation` | Where the database is created if the project has none: `eur3`, `nam5`, or a single region. It cannot be changed afterwards. |
| `region` | Where the video converter runs. Must match your Storage location. |
| `slack` | `false` or `true`. While it is `false`, nothing in the workspace mentions Slack. See [SYNC.md](SYNC.md). |
| `firebase` | The `firebaseConfig` values from Project settings, Your apps, in the Firebase console |

Then, in the Firebase console, enable the Google sign-in provider under Authentication and create a Firestore database in production mode. Finally:

```
npm install -g firebase-tools
firebase login
npm run build
cd site
firebase deploy --only hosting,firestore:rules
```

`studio.config.json` is listed in `.gitignore`, so it stays out of your repository.
