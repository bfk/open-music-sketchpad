/* ---------- library: every piece and saved version is one record, kept in this browser and synced when it can be ---------- */
const Lib = (() => {
  const K = 'oms:',
    R = new Map(),
    out = new Set();
  let col = null,
    ready = false,
    busy = false,
    timer;
  const ls = f => {
    try {
      return f(localStorage);
    } catch {
      return null;
    }
  };
  ls(s => {
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k.startsWith(K + 'r:'))
        try {
          const q = JSON.parse(s.getItem(k));
          if (q?.id && q.json) R.set(q.id, q);
        } catch {}
    }
  });
  const local = q => {
    const v = JSON.stringify(q);
    if (
      ls(s => {
        s.setItem(K + 'r:' + q.id, v);
        return 1;
      })
    )
      return;
    ls(s => {
      for (const k of Object.keys(s)) if (k.startsWith(K + 'h:')) s.removeItem(k);
      s.setItem(K + 'r:' + q.id, v);
    });
  }; /* undo history gives way to pieces when space runs out */
  const send = async () => {
    if (!col || !ready || busy || !out.size) return;
    busy = true;
    const id = [...out][0];
    out.delete(id);
    const q = R.get(id);
    let ok = true;
    try {
      if (q) {
        const { synced, ...d } = q;
        await col.doc(id).set(d);
        if (R.has(id)) {
          R.get(id).synced = true;
          local(R.get(id));
        }
      } else await col.doc(id).delete();
    } catch (e) {
      ok = false;
      out.add(id);
      if (e?.code === 'quota_exceeded') showMessage('Online storage is full. Your work is still saved in this browser');
    }
    busy = false;
    if (out.size) later(ok ? 50 : 8000);
  };
  const later = (ms = 1200) => {
    clearTimeout(timer);
    timer = setTimeout(send, ms);
  };
  window.claude
    ?.use?.('db')
    .then(db => {
      if (!db) return;
      col = db.collection('pieces');
      col.onSnapshot(
        sn => {
          if (sn.metadata?.fromCache) return;
          const seen = new Set();
          let ch = false;
          for (const d of sn.docs) {
            const q = d.data(),
              l = R.get(d.id);
            seen.add(d.id);
            if (!q?.json || (out.has(d.id) && !l)) continue;
            if (!l || q.updated > l.updated) {
              const n = { ...q, id: d.id, synced: true };
              R.set(d.id, n);
              local(n);
              ch = true;
              if (d.id === currentId && !dragging && !beforeEdit) incoming(q.json);
            } else if (l.updated > q.updated) out.add(d.id);
            else if (!l.synced) {
              l.synced = true;
              local(l);
            }
          }
          for (const [id, l] of R)
            if (!seen.has(id)) {
              if (l.synced && id !== currentId) {
                R.delete(id);
                ls(s => s.removeItem(K + 'r:' + id));
                ch = true;
              } else out.add(id);
            }
          ready = true;
          later(50);
          if (ch && atHome) listPieces();
        },
        () => {},
      );
    })
    .catch(() => {});
  return {
    get: id => R.get(id),
    all: kind => [...R.values()].filter(q => q.kind === kind).sort((a, b) => b.updated - a.updated),
    put(q) {
      q.synced = R.get(q.id)?.synced;
      R.set(q.id, q);
      local(q);
      out.add(q.id);
      later();
    },
    del(id) {
      for (const q of [...R.values()])
        if (q.id === id || q.of === id) {
          R.delete(q.id);
          ls(s => {
            s.removeItem(K + 'r:' + q.id);
            s.removeItem(K + 'h:' + q.id);
          });
          out.add(q.id);
        }
      later(50);
    },
    keepHistory(id, p, f) {
      let n = 40;
      const save = () =>
        ls(s => {
          let v = JSON.stringify([p.slice(-n), f.slice(-10)]);
          while (v.length > 6e5 && n > 4) {
            n = n >> 1;
            v = JSON.stringify([p.slice(-n), []]);
          }
          s.setItem(K + 'h:' + id, v);
          return 1;
        });
      clearTimeout(this.ht);
      this.ht = setTimeout(save, 400);
    },
    history: id => ls(s => JSON.parse(s.getItem(K + 'h:' + id))) || [[], []],
    pref: (k, v) =>
      ls(s => (v === undefined ? s.getItem(K + k) : v === null ? s.removeItem(K + k) : s.setItem(K + k, v))),
  };
})();
/* where a piece lives in the repo, and which versions of it this copy has seen */
const repoLink = () => {
  const q = Lib.get(currentId);
  return q?.repo ? { repo: q.repo, seen: q.seen || [] } : {};
};
const setRepoLink = (repo, h) => {
  const q = Lib.get(currentId);
  Lib.put({ ...q, repo, seen: [...((q.repo === repo && q.seen) || []), h].slice(-12) });
};
const incoming = j => {
  try {
    const n = Upgrade.run(JSON.parse(j));
    if (Format.problems(n).length) return;
    undoSteps.push(JSON.stringify(piece));
    redoSteps = [];
    piece = n;
    if (selected?.k === 'ev' && !eventById(selected.id)) selected = null;
    redraw();
    if (!$('side').contains(document.activeElement)) showPanel();
  } catch {}
};
/* a file with its name and type. Safari ignores the extension on data that doesn't say what it is */
const FILE_TYPES = { pdf: 'application/pdf', svg: 'image/svg+xml', json: 'application/json', md: 'text/markdown' },
  typedFile = (name, data) =>
    new File([data], name, { type: FILE_TYPES[name.split('.').pop()] || 'application/octet-stream' });
let downloads = window.claude
  ? null
  : {
      save: ({ filename, data }) => {
        const a = document.createElement('a'),
          u = URL.createObjectURL(typedFile(filename, data));
        a.href = u;
        a.download = filename;
        a.style.display = 'none';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 60000);
      },
    };
window.claude
  ?.use?.('downloads')
  .then(d => {
    downloads = d;
    if (selected?.k === 'piece') showPanel();
  })
  .catch(() => {});
