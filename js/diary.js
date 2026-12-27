// diary.js - renders the public drawing diary (diary.html) from projects/diary.json.
//
// Entries are written by the camera page (draw.html) when Yunyi posts a drawing:
// id, date, kind (look, thought or found), text, place and drawing. Notes stay in
// the language she wrote them in. An entry without a drawing is a written thought.

const DiaryPage = {
    entries: [],
    kind: 'all',
    shown: 30,

    async init() {
        try { document.getElementById('draw').hidden = !localStorage.getItem('draw:github-key'); } catch { /* storage is off */ }
        const status = document.getElementById('status');
        try {
            const response = await fetch('projects/diary.json', { cache: 'no-cache' });
            if (!response.ok) throw new Error(`Could not load the diary (${response.status})`);
            this.entries = (await response.json()).entries;
            // Newest day first. Entries of one day keep the order they were posted in.
            this.entries.sort((a, b) => b.date.localeCompare(a.date));
            status.remove();
            this.render();
            document.addEventListener('langchange', () => this.render());
        } catch (error) {
            status.textContent = error.message;
        }
    },

    render() {
        const kinds = document.getElementById('kinds');
        const days = document.getElementById('days');
        kinds.replaceChildren();
        days.replaceChildren();
        if (!this.entries.length) {
            days.append(this.el('p', 'empty', I18N.t('diary.empty')));
            return;
        }
        for (const kind of ['all', 'look', 'thought', 'found']) {
            const button = this.el('button', '', I18N.t('diary.' + kind));
            button.type = 'button';
            button.setAttribute('aria-pressed', kind === this.kind);
            button.onclick = () => { this.kind = kind; this.render(); };
            kinds.append(button);
        }
        const list = this.entries.filter(e => this.kind === 'all' || e.kind === this.kind);
        if (!list.length) days.append(this.el('p', 'empty', I18N.t('diary.none')));
        let day, grid;
        for (const entry of list.slice(0, this.shown)) {
            if (entry.date !== day) {
                day = entry.date;
                grid = this.el('div', 'day');
                days.append(this.el('h2', '', this.fmtDate(day)), grid);
            }
            grid.append(this.print(entry));
        }
        if (list.length > this.shown) {
            const more = this.el('button', 'button', I18N.t('diary.more'));
            more.onclick = () => { this.shown += 30; this.render(); };
            days.append(more);
        }
    },

    print(entry) {
        const figure = this.el('figure', `print ${entry.kind}${entry.drawing ? '' : ' words'}`);
        figure.id = entry.id;
        if (entry.drawing) {
            const link = this.el('a');
            link.href = entry.drawing;
            const img = this.el('img');
            img.src = entry.drawing.replace(/\.png$/, '_thumb.png');
            img.alt = entry.text || I18N.t('diary.' + entry.kind);
            img.loading = 'lazy';
            img.width = 480;
            img.height = 600;
            link.append(img);
            figure.append(link);
        }
        const caption = this.el('figcaption');
        if (entry.text) caption.append(this.el('p', '', entry.text));
        caption.append(this.el('small', '', [I18N.t('diary.' + entry.kind), entry.place].filter(Boolean).join(' · ')));
        figure.append(caption);
        return figure;
    },

    // Text is always set as text, never as HTML.
    el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    },

    fmtDate(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString(I18N.dateLocale(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    },
};

document.addEventListener('DOMContentLoaded', () => DiaryPage.init());
