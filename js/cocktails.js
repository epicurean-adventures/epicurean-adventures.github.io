// cocktails.js - renders Spencer's Creations, the featured cocktails at the top
// of the Spencer's Bar page (drinks.html), from projects/cocktails.json.
//
// Each cocktail has a photo (or several), a base spirit, a style, the glass,
// an ingredient list, and notes. Any of base / ingredients / dateMade / a
// photo's date may be null when unknown; the page then leaves that part out.
// Text data may be bilingual ({en, zh}); UI strings come from the I18N
// dictionary and the page re-renders on language toggle.

class CocktailsPage {
    constructor() {
        this.cocktails = [];
        this.grid = document.getElementById('cocktails-grid');
    }

    async init() {
        try {
            const response = await fetch('projects/cocktails.json');
            if (!response.ok) throw new Error(`Could not load cocktails.json (${response.status})`);
            const data = await response.json();
            this.cocktails = data.cocktails;
            this.render();
            // Deep link: drinks.html#cocktail-id opens that cocktail's details
            const hash = decodeURIComponent(window.location.hash.replace('#', ''));
            if (hash && this.cocktails.some(c => c.id === hash)) this.openModal(hash);
            document.addEventListener('langchange', () => this.render());
        } catch (error) {
            const err = document.getElementById('error-message');
            err.classList.remove('d-none');
            document.getElementById('error-text').textContent = error.message;
        }
    }

    baseLabel(base) {
        const key = 'base.' + base;
        const label = I18N.t(key);
        return label === key ? base : label;
    }

    // "Whiskey · Sour", or just the style when the base is not recorded
    styleLine(c) {
        return [c.base ? this.baseLabel(c.base) : null, I18N.tr(c.style)].filter(Boolean).join(' · ');
    }

    ratingHtml(c) {
        if (c.rating == null) return '';
        const full = Math.round(c.rating);
        let stars = '';
        for (let i = 1; i <= 5; i++) stars += `<i class="fa${i <= full ? 's' : 'r'} fa-star"></i>`;
        return `<span class="drink-rating" title="${c.rating}/5">${stars}</span>`;
    }

    render() {
        this.grid.innerHTML = this.cocktails.map(c => this.cardHtml(c)).join('');
        this.grid.querySelectorAll('[data-cocktail-id]').forEach(card => {
            card.addEventListener('click', () => this.openModal(card.dataset.cocktailId));
            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.openModal(card.dataset.cocktailId);
                }
            });
        });
    }

    // A featured card: larger photo, the name, the style and the notes
    cardHtml(c) {
        const cover = c.photos[0];
        const name = I18N.tr(c.name);
        const notes = I18N.tr(c.notes);
        const meta = [
            c.dateMade ? `<i class="fas fa-calendar-day me-1"></i>${this.fmtDate(c.dateMade)}` : '',
            c.photos.length > 1 ? `<i class="fas fa-camera me-1"></i>${c.photos.length} ${I18N.t('drinks.photos')}` : '',
        ].filter(Boolean).join(' &middot; ');
        return `
            <div class="plant-card creation-card" data-cocktail-id="${c.id}" role="button" tabindex="0">
                <img src="${cover.src}" alt="${this.esc(name)}" class="plant-card-img creation-card-img" loading="lazy" />
                <div class="plant-card-body">
                    <h3 class="creation-card-title">${this.esc(name)}</h3>
                    <div class="drink-style">${this.esc(this.styleLine(c))} ${this.ratingHtml(c)}</div>
                    ${notes ? `<p class="creation-card-notes">${this.esc(notes)}</p>` : ''}
                    ${meta ? `<div class="plant-card-date">${meta}</div>` : ''}
                </div>
            </div>`;
    }

    openModal(id) {
        const c = this.cocktails.find(x => x.id === id);
        if (!c) return;
        document.getElementById('cocktail-modal-title').textContent = I18N.tr(c.name);
        document.getElementById('cocktail-modal-body').innerHTML = this.modalHtml(c);
        history.replaceState(null, '', '#' + c.id);
        const modalEl = document.getElementById('cocktail-modal');
        modalEl.addEventListener('hidden.bs.modal', () => history.replaceState(null, '', ' '), { once: true });
        new bootstrap.Modal(modalEl).show();
    }

    modalHtml(c) {
        const name = I18N.tr(c.name);
        const gallery = c.photos.map(photo => `
            <figure class="plant-photo-figure">
                <a href="${photo.src}" target="_blank" rel="noopener">
                    <img src="${photo.src}" alt="${this.esc(name)}" loading="lazy" />
                </a>
                ${this.captionHtml(photo)}
            </figure>`).join('');
        const notes = I18N.tr(c.notes);
        const glass = I18N.tr(c.glass);
        const ingredients = c.ingredients && c.ingredients.length
            ? `<h6 class="mt-3"><i class="fas fa-list-ul me-1"></i>${I18N.t('cocktails.ingredients')}</h6>
               <ul class="mb-2">${c.ingredients.map(i => `<li>${this.esc(I18N.tr(i))}</li>`).join('')}</ul>`
            : '';

        return `
            <div class="d-flex flex-wrap gap-1 mb-2 align-items-center">
                ${c.base ? `<span class="badge text-bg-warning">${this.esc(this.baseLabel(c.base))}</span>` : ''}
                <span class="badge text-bg-light border">${this.esc(I18N.tr(c.style))}</span>
                ${glass ? `<span class="badge text-bg-light border"><i class="fas fa-martini-glass me-1"></i>${this.esc(glass)}</span>` : ''}
                ${this.ratingHtml(c)}
            </div>
            ${notes ? `<p class="mb-1">${this.esc(notes)}</p>` : ''}
            ${c.dateMade ? `<p class="small text-muted"><i class="fas fa-calendar-day me-1"></i>${I18N.t('cocktails.made')} ${this.fmtDate(c.dateMade)}</p>` : ''}
            ${ingredients}
            <h6 class="mt-3"><i class="fas fa-images me-1"></i>${I18N.t('drinks.photosHeading')}</h6>
            <div class="plant-timeline">${gallery}</div>`;
    }

    // Photo caption: optional text (e.g. which version this is) and optional date
    captionHtml(photo) {
        const parts = [
            photo.caption ? this.esc(I18N.tr(photo.caption)) : '',
            photo.date ? `<i class="fas fa-calendar-day me-1"></i>${this.fmtDate(photo.date)}` : '',
        ].filter(Boolean);
        return parts.length ? `<figcaption>${parts.join(' &middot; ')}</figcaption>` : '';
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
    // drinks.js waits on this before scrolling to the collection, since the
    // cocktail cards above it change the page height when they render.
    window.cocktailsReady = new CocktailsPage().init();
});
