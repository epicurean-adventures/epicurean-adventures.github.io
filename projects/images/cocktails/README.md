# Cocktail pictures

Photos for Spencer's Creations, the featured cocktails at the top of
`drinks.html` (Spencer's Bar). One folder per cocktail
(folder name = the cocktail's `id` in `projects/cocktails.json`).

- `01.jpg` (max 1600 px) + `01_thumb.jpg` (max 600 px); more photos of the same
  cocktail get `02`, `03`, ...
- Untouched originals live in `_originals/` as `<cocktail-id>__<original-name>`
  (gitignored).
- Add each photo to the cocktail's `photos` array in `projects/cocktails.json`;
  the first photo is the card cover.

Fields in `cocktails.json`: `name`, `style`, `glass`, `notes` and each entry of
`ingredients` are bilingual (`{en, zh}`). `base` (`Rum` / `Whiskey` / ...)
drives the filter chips, built from the data. A photo may carry a bilingual
`caption` (e.g. which version of the drink it shows). `base`, `ingredients`, `dateMade`
and a photo's `date` may be null when unknown; the page then leaves them out.
