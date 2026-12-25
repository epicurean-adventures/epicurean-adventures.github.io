# Kombucha pictures

Images for `kombucha.html` (Spencer's Brewery). It is a standalone page with
the feel of a small market stall, and its own look is in `css/brewery.css`.
The logo keeps the two bold inks of the real bottle stickers (near-black
`#222225` and orange `#ea7d33`). The page around it is quieter: the orange is
muted wherever it covers a large area, and frames are soft tan lines instead
of black. All photos sit in one strip above the lineup. Every batch is then an
even card with a small striped valance and its ingredient sketches.

## Logo

`logo.svg` is the Spencer's Brewery logo (calico cat beside a tipped-over
bottle), converted from the vector `logo.pdf` in the drawing source folder
and cropped to the artwork. It has a transparent background and only the two
ink colors. It appears once, on the shop sign at the top of the page.

## Batch photos

One folder per batch (folder name = the batch's `id` in
`projects/kombucha.json`).

- `01.jpg` (max 1600 px) + `01_thumb.jpg` (max 600 px); more photos of the same
  batch get `02`, `03`, ...
- Untouched originals live in `_originals/` as `<batch-id>__<original-name>`
  (gitignored).
- Add each photo to the batch's `photos` array; a batch may have none.
- The page shows them in the photo strip with a small batch number tag.

## Kitchen photos

`kitchen/01.jpg` + `01_thumb.jpg`, ...: behind-the-scenes photos that do not
belong to one batch. They are listed in the top-level `kitchen` array of
`kombucha.json` and shown at the end of the photo strip.

## Ingredient sketches

`ingredients/<key>.png`, one square 400 px sketch per ingredient on a plain
white background (the page blends the white away). The key is a flavoring's
`key` in `kombucha.json`, or the tea name in lower case with dashes.

The sketches have black brush outlines and bright natural colors. Yunyi is
replacing the generated ones with her own drawings.

Yunyi drew `earl-grey`, `green-tea`, `blackberry` and `ginger` by hand in her
sketch pad. Each drawing is cropped, centered on white and saved at 400 px. Do
not run `tools/vivid_sketches.py` over these four files.

The other sketches (`turmeric`, `prickly-pear`, `grapefruit`, `persimmon`) were
made in two steps:

1. Gemini drew each ingredient with soft, muted colors from the logo as a
   style reference. Those drawings are kept in `_originals/sketches/muted/`
   (gitignored), next to an earlier orange and black set in
   `_originals/sketches/orange/`.
2. `tools/vivid_sketches.py` made the colors vivid and left the outlines and
   the white paper alone. For a new ingredient, put its muted drawing in the
   muted folder and run
   `python3 tools/vivid_sketches.py projects/images/kombucha/_originals/sketches/muted projects/images/kombucha/ingredients`.

- Teas: `earl-grey`, `green-tea`
- Flavorings: `blackberry`, `ginger`, `turmeric`, `prickly-pear`, `grapefruit`,
  `persimmon`

After adding a sketch file, add its key to the top-level `sketches` array in
`kombucha.json`; only listed keys are loaded. An ingredient that is not listed
shows as a dotted ring with its initial.

## Data

Fields in `kombucha.json`: `batch` (number), `name`, `notes`, each entry of
`flavorings` and a photo's `caption` are bilingual (`{en, zh}`). `tea`,
`bottled` (the date written on the label) and a photo's `date` may be null when
unknown; the page then leaves them out.
