// bakery.js - renders Niuniu Bakery (bakery.html) and the kitchen (kitchen.html).
//
// Both pages are standalone. Each names its data file in <body data-items>.
// An item has a bilingual `name`, a `photo`, and optional bilingual `notes`
// and a `date`. The bakery file also lists `categories`, which become the
// round photo buttons (images/bakery/cat-<category>.jpg) above the case.

const ItemsPage = {
    data: null,
    kind: 'all',

    async init() {
        const status = document.getElementById('status');
        try {
            const response = await fetch(document.body.dataset.items);
            if (!response.ok) throw new Error(`Could not load the page data (${response.status})`);
            this.data = await response.json();
            status.remove();
            this.render();
            document.addEventListener('langchange', () => this.render());
        } catch (error) {
            status.textContent = error.message;
        }
    },

    render() {
        const kinds = document.getElementById('kinds');
        if (kinds) {
            kinds.innerHTML = ['all', ...this.data.categories].map(c => `
                <button type="button" data-kind="${c}" aria-pressed="${c === this.kind}">
                    <img src="projects/images/bakery/${c === 'all' ? 'logo.svg' : `cat-${c}.jpg`}" alt="" />
                    ${this.esc(I18N.t('bakery.' + c))}
                </button>`).join('');
            kinds.onclick = e => {
                const button = e.target.closest('button');
                if (!button) return;
                this.kind = button.dataset.kind;
                this.render();
                kinds.querySelector(`[data-kind="${this.kind}"]`).focus({ preventScroll: true });
            };
        }
        document.getElementById('items').innerHTML = this.data.items
            .filter(i => this.kind === 'all' || i.category === this.kind)
            .map(i => {
                const name = this.esc(I18N.tr(i.name));
                const more = [i.notes ? this.esc(I18N.tr(i.notes)) : '', i.date ? this.fmtDate(i.date) : ''].filter(Boolean);
                return `
                <figure id="${i.id}">
                    <img src="${i.photo}" alt="${name}" loading="lazy" />
                    <figcaption><strong>${name}</strong>${more.map(m => `<span>${m}</span>`).join('')}</figcaption>
                </figure>`;
            }).join('');
    },

    fmtDate(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString(I18N.dateLocale(), { year: 'numeric', month: 'short', day: 'numeric' });
    },

    esc(text) {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : text;
        return div.innerHTML.replace(/"/g, '&quot;');
    },
};

document.addEventListener('DOMContentLoaded', () => ItemsPage.init());
