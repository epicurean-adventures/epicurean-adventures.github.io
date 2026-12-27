// draw-post.js - posts drawings from draw.html to the website.
//
// Each post is one commit on `main`, made through the GitHub API: the picture,
// its thumbnail and the entry in projects/diary.json. The key is a fine-grained
// GitHub token that Yunyi pastes once. It stays in this browser and is never
// part of the repo.
window.DiaryPost = (() => {
    const REPO = 'epicurean-adventures/epicurean-adventures.github.io';
    const DATA = 'projects/diary.json';
    const FOLDER = 'projects/images/diary/';
    const KEY = 'draw:github-key';

    const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const fail = (message, setup = false) => Object.assign(new Error(message), { setup });

    async function api(method, path, body, raw) {
        let response;
        try {
            response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
                method,
                cache: 'no-store',
                headers: {
                    Authorization: `Bearer ${api.key || read()}`,
                    Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
                },
                body: body && JSON.stringify(body),
            });
        } catch {
            throw fail('GitHub could not be reached. Check your connection and try again.');
        }
        if (response.ok) return raw ? response.text() : response.json();
        if (response.status === 401) throw fail('GitHub did not accept the key. It may have expired, so please make a new one.', true);
        if (response.status === 403 || (response.status === 404 && method === 'POST')) {
            throw fail('This key cannot change the website. Check that it covers epicurean-adventures.github.io and that Contents is set to Read and write.', true);
        }
        throw Object.assign(fail(`GitHub answered with an error (${response.status}). Please try again.`), { status: response.status });
    }

    const blob = async (content, encoding = 'base64') => (await api('POST', 'git/blobs', { content, encoding })).sha;

    // change(entries) edits the list in place and returns the files to write or delete.
    // If someone else pushed in the meantime, the change is applied again on top of theirs.
    async function commit(message, change) {
        for (let attempt = 0; ; attempt++) {
            const head = (await api('GET', 'git/ref/heads/main')).object.sha;
            const base = (await api('GET', `git/commits/${head}`)).tree.sha;
            const data = JSON.parse(await api('GET', `contents/${DATA}?ref=${head}`, null, true));
            const files = await change(data.entries);
            const now = new Date();
            data.updated = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
            files.push([DATA, await blob(JSON.stringify(data, null, 1), 'utf-8')]);
            const tree = await api('POST', 'git/trees', {
                base_tree: base,
                tree: files.map(([path, sha]) => ({ path, mode: '100644', type: 'blob', sha })),
            });
            const made = await api('POST', 'git/commits', { message, tree: tree.sha, parents: [head] });
            try {
                await api('PATCH', 'git/refs/heads/main', { sha: made.sha, force: false });
                return;
            } catch (error) {
                if (![409, 422].includes(error.status) || attempt >= 3) throw error;
            }
        }
    }

    return {
        keyPage: 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({
            name: 'Drawing diary',
            description: 'Posts drawings to epicurean-adventures.github.io',
            target_name: 'epicurean-adventures',
            expires_in: '365',
            contents: 'write',
        }),
        get connected() { return !!read(); },
        // Making a loose blob proves that the key can write, and changes nothing on the site.
        async connect(key) {
            api.key = key;
            try { await blob('drawing diary', 'utf-8'); } finally { api.key = null; }
            try { localStorage.setItem(KEY, key); } catch { throw fail('This browser cannot remember the key. Try a normal window that is not private.'); }
        },
        disconnect() { try { localStorage.removeItem(KEY); } catch {} },
        async post(entry, picture, thumb) {
            const files = picture ? [[`${FOLDER}${entry.id}/drawing.png`, await blob(picture)], [`${FOLDER}${entry.id}/drawing_thumb.png`, await blob(thumb)]] : [];
            entry.drawing = picture ? `${FOLDER}${entry.id}/drawing.png` : null;
            await commit('Post a drawing to the diary', entries => {
                const i = entries.findIndex(e => e.id === entry.id);
                if (i >= 0) entries[i] = entry; else entries.unshift(entry);
                return [...files];
            });
        },
        async remove(id) {
            await commit('Take a drawing off the diary', entries => {
                const i = entries.findIndex(e => e.id === id);
                if (i < 0) return [];
                const [entry] = entries.splice(i, 1);
                return entry.drawing ? [[entry.drawing, null], [entry.drawing.replace(/\.png$/, '_thumb.png'), null]] : [];
            });
        },
    };
})();
