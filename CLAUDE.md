# Epicurean Adventures

Personal website of Yunyi and Spencer. It is a static site with no build step,
served by GitHub Pages from the `main` branch.

## Writing

These rules cover all text on the site (page copy, notes, captions) in English
and Chinese, and the replies written while working on it.

- Write normal, complete sentences that flow well.
- Do not build a sentence as one phrase, a comma, then another phrase.
  - Avoid: "Small batches, big fizz."
  - Avoid: "A stronger brew, flavored with persimmon."
  - Avoid: "Four ingredients in equal parts, shaken."
  - Preferred: "This Earl Grey kombucha is a stronger brew flavored with persimmon."
  - Preferred: "Four ingredients are shaken in equal parts."
- Give every sentence a subject and a verb. Short labels and captions may stay
  as plain phrases ("Bottling day"), as long as they have no comma splice.
- Do not tack a modifier onto the end of a sentence after a comma. Put it
  inside the sentence.
- Commas in an ordinary list ("blackberries, ginger and turmeric") are fine.
- No em-dashes unless absolutely necessary.
- State only what is known. Do not add claims such as "organic" or "raw"
  unless Yunyi or Spencer said so.

## Layout

- Pages are plain HTML at the repo root (`drinks.html`, `kombucha.html`, ...).
- `drinks.html` is Spencer's Bar. Spencer's cocktails (`projects/cocktails.json`)
  are featured at the top, and the bottles we have tried (`projects/drinks.json`)
  sit below them as the quieter "Bar collection".
- `navbar.html`, `sidebar.html` and `footer.html` are loaded into each page by
  `js/includes.js`.
- Content lives in JSON files in `projects/` and is rendered by one script per
  page in `js/`.
- All visible text is bilingual. Interface strings are in `js/i18n.js`, and
  data fields are `{ "en": ..., "zh": ... }`.
- `drinks.html` (Spencer's Bar) keeps the site navbar and sidebar and adds
  its own speakeasy look in `css/bar.css`, scoped to `body.bar-page`: a warm
  near-black background, brass lines, cream text, Playfair Display for names
  and EB Garamond for reading text. It should feel like an elegant speakeasy
  and not like a sports bar.
- `kombucha.html` (Spencer's Brewery) is a standalone page. It does not load
  the navbar, sidebar or site styles, and its whole look is in
  `css/brewery.css`. The logo and the word "Kombucha" appear once, on the shop
  sign at the top. Only the logo uses the bold black and orange; the page keeps
  the orange muted on large areas and uses soft tan frames. All photos share
  one strip above the lineup, and each batch is an even card.
- `bakery.html` (Niuniu Bakery) and `kitchen.html` (Pookah and Niuniu's Kitchen)
  are standalone pages that share `js/bakery.js` and `css/bakery.css`. The
  bakery is the brand and follows its logo (cream, tabby brown and ear pink).
  The kitchen is the casual page and is just for fun (pot red and butter
  yellow). Their items are in `projects/bakery.json` and `projects/kitchen.json`.
- `diary.html` (Drawing Diary) is a standalone public page that shows the
  drawings in `projects/diary.json`. It looks like a toy camera with a yellow
  body, black parts, a red shutter and white prints.
- `draw.html` is Yunyi's own camera page, where she draws and posts to the diary.
  It is in English only. Unposted drawings stay in her browser. Its Post button
  commits to `main` through the GitHub API (`js/draw-post.js`) with a key that
  she pastes once and that never goes in the repo. Do not add outside scripts to
  this page, and keep its Content-Security-Policy strict.
- Posting adds commits from her phone, so pull before you edit `projects/diary.json`.

## Images

- Each item has its own folder under `projects/images/<page>/`.
- Every photo has a full version (max 1600 px) and a `_thumb` version
  (max 600 px).
- Untouched originals go in the gitignored `_originals/` folder.
- Each image folder's `README.md` describes its naming and data fields.

## Data files

- JSON is written with one-space indentation, no ASCII escaping and no trailing
  newline.

## Commit and publish

- Commit or push only when asked. Pushing to `main` publishes the site.
- Stage specific files, not `git add -A`.
