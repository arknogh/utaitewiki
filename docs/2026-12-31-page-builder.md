# Utaite Page Builder, rebuilt

Address: `/upb/`. Approved by Ark on 2026-12-31.

**Why:** the wiki's tutorial sends beginners here. The old form had 130 boxes, lost some of what was typed, and wrote things the infobox no longer accepts.

**A good result:** a beginner pastes some links, fills in what they know, and leaves with a clean page.

## Approaches

| Approach | For | Against |
|---|---|---|
| **New page at the same address** (picked) | Same link, no build step, fits the other tools | Everything is written again |
| Repair the old form | Least work | Still 130 boxes |
| A gadget on the wiki | Knows who is logged in | Harder to find and to maintain |

## What it does

- One box takes all account links and recognizes the site. A site it doesn't know goes in `othersns`, where the infobox does its own check.
- The wiki draws the preview (`action=parse`, nothing is saved), so its warnings show here too.
- It says when the page already exists or a picture isn't on the wiki.
- What is typed stays in the browser (`localStorage`).
- Empty fields never reach the wikitext, and no placeholder does either.
- The layout follows `Template:Utaite/preload`.

**Not included:** editing existing pages, saving to the wiki, the other tools.

## Files

| File | Job |
|---|---|
| `upb/sites.js` | The list of sites, `readLinks(text)`, `readVideo(text)` |
| `upb/wikitext.js` | `emptyDraft()`, `cleanDraft(data)`, `buildPage(draft)`, `checkDraft(draft)` |
| `upb/wiki.js` | Everything that asks utaite.wiki |
| `upb/app.js` | The form, autosave, preview and buttons |
| `upb/index.html`, `upb/style.css` | The page |
| `tests/upb/*.test.mjs` | `node --test "tests/upb/*.test.mjs"` |

When a site is added to `Module:SNS/sites` on the wiki, add it to `upb/sites.js` too. Until then its links still work through `othersns`.

## Steps

1. `sites.js` and `wikitext.js` with tests.
2. The page.
3. Output checked against the live wiki, without saving.
4. Desktop, phone, light and dark.
5. Shown to Ark, then published.
