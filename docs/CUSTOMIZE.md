# Making it yours

## How it looks

Open the menu at your name and choose **Appearance**. An admin sets this for everyone:

- a background tone, and an accent color for each part of the workspace
- a background picture, with a slider for how much it is darkened
- your logo and the icon in the browser tab
- a typeface for text and one for headings, from a short list that reads well
- the headline and the text on the start page

![The Appearance page](images/appearance.jpg)

Changes show at once on your own screen, and reach everyone else when you press Save. Pictures are made small in the browser and kept in the database, so they cost nothing and need no file storage.

The typefaces come from Google Fonts: when one is chosen, each visitor's browser fetches it from Google. Leave both on the standard choice if you do not want that.

## Name, domain and labels

Everything that names your studio, your game or your partner comes from `studio.config.json`. Change it and run `npm run deploy`.

## Icon

Put a square PNG named `favicon.png` next to `setup.js`. It is copied into the site on the next build.

## Logo

The corner of the page shows `studioShort` in type. To use a drawn logo, open `src/public/index.html`, find `<symbol id="wordmark"` near the top of `<body>`, and replace what is inside it with your own SVG paths. Keep the `id` and set the `viewBox` to match your drawing. Use `fill="currentColor"` so it follows the page colors.

## Colors and type

The colors are CSS variables at the top of the `<style>` block in `src/public/index.html` (for example `--ember` and `--teal`). The typefaces are loaded from Google Fonts in the `<head>`.

The page background is a plain gradient on `.backdrop`. Replace it with your own picture if you like.

## The story structure

Games are built differently, so nothing about the structure is fixed. The Set up button gives you an opening, a home, two worlds and a finale as a starting point. Under **Settings**, Story structure, an admin can:

- switch acts off altogether, or add, remove and reorder them
- add a chapter or world with any number of levels, with or without a boss
- add, remove and reorder single levels, bosses and sequences (a sequence is a part that is not a level, such as an opening)
- move a chapter up, down, or into another act
- say whether the player returns home between levels

![The structure editor](images/structure.jpg)

Removing takes a level or a chapter out of the game. What was written about it is kept, and it can be put back from the list of removed things at the bottom of the box. Names and texts are edited in Narrative.

The same link is in the Narrative menu, under the list of levels.

## Controller scheme and keyboard

Design has a Controller scheme page with a drawn controller for each platform and a keyboard with a mouse. It starts with nothing assigned. Turn on Edit, click a button or a key, write what it does and choose which player it belongs to. The names shown for the two players come from the Design pages with the ids `char-player1` and `char-player2`, which the Design starter creates.

## Extra playtest questions, risks, known issues

These are edited by admins inside the workspace. No code changes are needed.

## Removing a part

Each of the five parts is a tab in the top bar. To hide one, search `src/public/app.js` for `sideSwitch` and for `partsw`, and remove its entry in both places. The pages still exist by address, so also remove links to them from the start page if you want them gone.
