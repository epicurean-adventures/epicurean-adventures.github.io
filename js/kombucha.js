// kombucha.js - renders Spencer's Brewery (kombucha.html) from projects/kombucha.json.
//
// The page is standalone (no site navbar or sidebar). All photos sit together
// in one strip above the lineup: each batch's photos (tagged with the batch
// number), then the top-level `kitchen` photos that belong to no batch. Every
// batch is then an even card: the batch number, name and bottling date, its
// notes, and its ingredient sketches (the tea, then the flavorings). The logo
// and the word "Kombucha" are left to the shop sign at the top of the page.
// tea / bottled / a photo's date may be null and photos may be empty; the
// page then leaves that part out.
//
// Ingredient sketches live in projects/images/kombucha/ingredients/<key>.png.
// The key is the flavoring's `key`, or the tea name in lower case with dashes
// (Earl Grey -> earl-grey). Only keys listed in the top-level `sketches` array
// of kombucha.json are loaded, so a sketch that does not exist yet costs no
// failed request; it shows as a dotted ring with the ingredient's initial.
//
// Text data may be bilingual ({en, zh}); UI strings come from the I18N
// dictionary and the page re-renders on language toggle.

class BreweryPage {
    constructor() {
        this.batches = [];
        this.sketches = new Set();  // ingredient keys that have a sketch file
        this.kitchen = [];          // behind-the-scenes photos, not tied to a batch
        this.listEl = document.getElementById('brewery-batches');
        this.sofarEl = document.getElementById('brewery-sofar');
        this.statusEl = document.getElementById('brewery-status');
        this.artRoot = 'projects/images/kombucha/ingredients/';
    }

    async init() {
        try {
            const response = await fetch('projects/kombucha.json');
            if (!response.ok) throw new Error(`Could not load kombucha.json (${response.status})`);
            const data = await response.json();
            this.batches = data.batches;
            this.sketches = new Set(data.sketches || []);
            this.kitchen = data.kitchen || [];
            this.statusEl.remove();
            this.render();
            document.addEventListener('langchange', () => this.render());
        } catch (error) {
            this.statusEl.textContent = error.message;
        }
    }

    teaLabel(tea) {
        const key = 'tea.' + tea;
        const label = I18N.t(key);
        return label === key ? tea : label;
    }

    render() {
        this.sofarEl.textContent = I18N.t('kombucha.sofar').replace('{n}', this.batches.length);
        this.listEl.innerHTML = this.batches.map(b => this.batchHtml(b)).join('');
        const photos = [
            ...this.batches.flatMap(b => b.photos.map(p => ({
                photo: p,
                name: I18N.tr(b.name),
                tag: I18N.t('kombucha.no').replace('{n}', b.batch),
            }))),
            ...this.kitchen.map(p => ({ photo: p, name: I18N.t('kombucha.gallery'), tag: '' })),
        ];
        document.getElementById('brewery-gallery').hidden = !photos.length;
        document.getElementById('brewery-gallery-photos').innerHTML =
            photos.map(x => this.photoHtml(x.photo, x.name, x.tag)).join('');
        // A sketch that is not there yet: swap the image for the dotted ring
        this.listEl.querySelectorAll('.ingredient-art img').forEach(img => {
            const fallback = () => {
                const art = img.parentElement;
                art.classList.add('missing');
                art.textContent = img.dataset.initial;
            };
            if (img.complete && !img.naturalWidth) fallback();
            else img.addEventListener('error', fallback, { once: true });
        });
    }

    batchHtml(b) {
        const name = I18N.tr(b.name);
        const notes = I18N.tr(b.notes);
        const ingredients = [
            b.tea ? { name: this.teaLabel(b.tea), key: this.slug(b.tea), tea: true } : null,
            ...(b.flavorings || []).map(f => ({ name: I18N.tr(f), key: f.key })),
        ].filter(Boolean);

        return `
            <article class="booth" id="${b.id}">
                <div class="booth-awning" aria-hidden="true"></div>
                <div class="booth-body">
                    <div class="booth-head">
                        <span class="booth-no">${this.esc(I18N.t('kombucha.no').replace('{n}', b.batch))}</span>
                        <h3 class="booth-name">${this.esc(name)}</h3>
                        ${b.bottled ? `<span class="booth-date">${this.esc(I18N.t('kombucha.bottled').replace('{date}', this.labelDate(b.bottled)))}</span>` : ''}
                    </div>
                    ${notes ? `<p class="booth-notes">${this.esc(notes)}</p>` : ''}
                    ${ingredients.length ? `<ul class="ingredients" aria-label="${this.esc(I18N.t('kombucha.ingredients'))}">${ingredients.map(i => this.ingredientHtml(i)).join('')}</ul>` : ''}
                </div>
            </article>`;
    }

    ingredientHtml(i) {
        const initial = (i.name || '?').trim().charAt(0).toUpperCase();
        const art = i.key && this.sketches.has(i.key)
            ? `<div class="ingredient-art"><img src="${this.artRoot}${i.key}.png" alt="" data-initial="${this.esc(initial)}" /></div>`
            : `<div class="ingredient-art missing">${this.esc(initial)}</div>`;
        return `
            <li class="ingredient">
                ${art}
                <div class="ingredient-name">${this.esc(i.name)}</div>
            </li>`;
    }

    photoHtml(photo, name, tag) {
        const caption = [
            photo.caption ? this.esc(I18N.tr(photo.caption)) : '',
            photo.date ? this.fmtDate(photo.date) : '',
        ].filter(Boolean).join(' &middot; ');
        return `
            <figure class="snapshot">
                ${tag ? `<span class="snapshot-tag">${this.esc(tag)}</span>` : ''}
                <a href="${photo.src}" target="_blank" rel="noopener">
                    <img src="${photo.thumb}" alt="${this.esc(caption ? `${name}: ${I18N.tr(photo.caption) || ''}` : name)}" loading="lazy" />
                </a>
                ${caption ? `<figcaption>${caption}</figcaption>` : ''}
            </figure>`;
    }

    slug(text) {
        return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    // The date the way it is written on the bottle: 11/15/2026
    labelDate(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return `${m}/${d}/${y}`;
    }

    fmtDate(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString(I18N.dateLocale(), { year: 'numeric', month: 'short', day: 'numeric' });
    }

    esc(text) {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new BreweryPage().init();
});
