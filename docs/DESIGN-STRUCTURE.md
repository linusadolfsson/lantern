# A recommended structure for the Design part

The Design starter (`starter/design-base.json`) gives you 19 pages in the chapters below. This page explains why they are there and how to grow from them.

## Principles

1. **One page, one question.** A page should answer something a teammate actually asks: "how does health work?", not "gameplay". If a page answers three questions, split it.
2. **Write the rule, then the reason.** "The player never loses progress inside a level, because failing should cost time, not work." The reason is what lets someone decide the case you did not think of.
3. **Each thing lives in one place.** Story and levels belong to Narrative. Design links to them. When the same fact is written twice, one of them will be wrong within a month.
4. **Mark what is decided.** Every page has a status: draft, in review, current, reference. An honest "draft" is more useful than a confident page nobody agreed to.
5. **Open questions are content.** Put them on the page as questions. They show up under Together, where the other party can answer.
6. **Numbers go in tables.** Tuning values change often and get compared. Use the table blocks, with one row per value.

## The chapters

| Chapter | What belongs there | Starter pages |
|---|---|---|
| **Game overview** | What the game is, for whom, on what | Vision and pillars, Audience and platforms |
| **Core loop and structure** | What the player does, at every time scale | Core loop, Campaign structure |
| **Characters and controls** | Who the player is and how they handle | Player 1, Player 2 |
| **Abilities and interactions** | One page per ability, using the Ability template | Movement |
| **World systems** | Rules the world follows everywhere | World rules |
| **Worlds and places** | One page per world, linked to its levels in Narrative | Worlds overview |
| **Enemies, bosses and creatures** | One page each, using the Enemy and Boss templates | Enemy design rules |
| **Home, progression and rewards** | The hub, unlocks, collectibles | Home and progression |
| **Health, saving and replay** | Failure, checkpoints, saves, replay | Health and checkpoints, Saving and replay |
| **Narrative and world rules** | The story as every discipline needs to know it | Story summary |
| **Presentation and accessibility** | Look, sound, interface, access | Art direction, Audio direction, UI and HUD, Accessibility |
| **Pipelines and tech** (under Production) | How each kind of work is done | How a level is made |

## How to grow it

- **Start with Vision and pillars and the Core loop.** Nothing else can be judged until those two exist. Half a page each is enough.
- **Add a page when a question comes up twice.** Use the template buttons in each chapter: enemy, boss, ability, mechanic, pipeline, technical page. A template gives the page the same sections as its siblings, which is what makes them comparable.
- **Fill in the Controller scheme early.** It is the fastest way to find out that two abilities want the same button.
- **Keep Player 2 or delete it.** If the game is for one player, remove the page so nobody wonders.
- **Review on a rhythm.** Before each milestone, go through the pages marked draft and either agree them or write down what is blocking.

## What to avoid

- A single long "GDD" page. Nobody reads it and nobody can link to the part they mean.
- Pages that describe the build instead of the intent. The build is in the build. Write what should be true.
- Pages with no owner. Put a name on each one, even if it is the same name.
