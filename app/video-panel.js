/* Choosing a piece's clips: in a section's settings, a cue's, and the piece's. */
const videoPlaceFor = () => `${REPO}/${source?.name || Repo.slug(piece.title || 'untitled')}`;
const clipTime = s => {
  const m = Math.floor(s / 60),
    q = Math.round((s - m * 60) * 100) / 100;
  return `${m}:${q < 10 ? '0' : ''}${q}`;
};
const uploadLink = () => {
  const at = Clips.place(piece.video);
  return `<a class="btn plain" href="https://github.com/${esc(at.repo)}/upload/${Clips.BRANCH}/${esc(at.folder)}" target="_blank" rel="noopener">Add clips on GitHub</a>`;
};
/* The places in a section where a clip can start: its beginning, and any cue inside it. e is missing if there's no cue there yet. */
const clipStarts = o => {
  const inside = piece.ev.filter(e => e.type === 'cue' && e.t > o.t - 0.5 && e.t < o.e - 0.5).sort((a, b) => a.t - b.t),
    first = inside.find(e => e.t < o.t + 0.5);
  return [
    { e: first, t: o.t, label: 'Clip at the start' },
    ...inside
      .filter(e => e !== first)
      .map(e => ({ e, t: e.t, label: `Clip at the cue${e.text ? ` “${e.text}”` : ''}, ${clockTime(e.t)}` })),
  ];
};
const clipFields = (starts, id) =>
  starts
    .map(({ e, label }, k) => {
      const c = e?.clip,
        n = `${id}-${k}`,
        loop = c && Clips.loops(c);
      return (
        `<div class="clip">` +
        choiceField(`${n}-file`, esc(label), esc(c?.file || ''), [
          ['', 'None: carry on with the one before'],
          ...(c ? [[esc(c.file), esc(c.file)]] : []),
        ]) +
        (c
          ? `<div class="two"><div>${textField(`${n}-fade`, 'Fade in, seconds', c.fade || 0, 'inputmode="decimal"')}</div><div>${pickField(
              `${n}-end`,
              'Then',
              loop ? 'loop' : '',
              [
                ['', 'Hold'],
                ['loop', 'Loop'],
              ],
            )}</div></div>` +
            (loop
              ? `<div class="two"><div>${textField(`${n}-from`, 'Loop from', clipTime(c.from))}</div><div>${textField(`${n}-to`, 'to', clipTime(c.to))}</div></div>`
              : '')
          : '') +
        `</div>`
      );
    })
    .join('');
/* A clip can only start on a cue, so choosing one adds the cue if it isn't there */
const bindClipFields = (starts, id) => {
  const change = (s, f) => {
    makeEdit(() => {
      let e = s.e && eventById(s.e.id);
      if (!e) piece.ev.push((e = { id: uid(), type: 'cue', lane: '', t: s.t, d: 0, text: '' }));
      const c = f(e.clip);
      if (c) e.clip = c;
      else delete e.clip;
    });
    refreshPanel();
  };
  const refuse = why => {
    showMessage(why);
    refreshPanel();
  };
  starts.forEach((s, k) => {
    const at = q => $(`${id}-${k}-${q}`),
      c = s.e?.clip;
    at('file').onchange = x => {
      const file = x.target.value;
      change(s, c => file && { ...(c?.file === file ? c : { fade: c?.fade ?? 1 }), file });
    };
    if (!c) return;
    at('fade').onchange = x => {
      const n = parseFloat(x.target.value);
      if (!(n >= 0 && n <= 60)) return refuse('Write a number of seconds, from 0 to 60');
      change(s, c => ({ ...c, fade: n }));
    };
    at('end').onchange = x =>
      change(s, ({ from, to, ...c }) =>
        x.target.value ? { ...c, from: 0, to: Math.max(2, Math.round(sectionAt(s.t).s.d)) } : c,
      );
    for (const q of ['from', 'to'])
      if (at(q))
        at(q).onchange = x => {
          const n = parseTime(x.target.value),
            next = { ...c, [q]: n };
          if (n === null || Clips.problems(next).length)
            return refuse('Write times such as 1:12, with the loop at least a second long');
          change(s, () => next);
        };
  });
};
/* Fill the menus with what's in the folder, and say if a chosen clip isn't there */
const listClips = async (starts, id, again) => {
  let list, said;
  try {
    list = await videoFolder(again);
    said = !list
      ? `There's nothing at ${piece.video} yet. Add clips on GitHub, then look again.`
      : !list.length
        ? `No MP4 files at ${piece.video} yet.`
        : `${list.length === 1 ? 'One clip' : list.length + ' clips'} at ${piece.video}.`;
  } catch (e) {
    said = e.status ? e.message : 'GitHub could not be reached, so only the clips already chosen are listed.';
  }
  if (!$(`${id}-said`)) return;
  $(`${id}-said`).textContent = said;
  if (!list) return;
  starts.forEach((s, k) => {
    const m = $(`${id}-${k}-file`),
      now = s.e?.clip?.file;
    if (!m) return;
    for (const { file } of list) if (file !== now) m.add(new Option(file, file));
    if (now && !list.some(q => q.file === now)) m.selectedOptions[0].textContent = `${now} (not in the folder)`;
  });
};
const clipChooser = (starts, id) =>
  clipFields(starts, id) +
  `<p id="${id}-said">Asking GitHub</p><div class="acts">${uploadLink()}<button id="${id}-again">Look again</button></div>`;
const bindClipChooser = (starts, id) => {
  bindClipFields(starts, id);
  listClips(starts, id);
  $(`${id}-again`).onclick = async () => {
    await videoFolder(true).catch(() => {});
    refreshPanel();
  };
};
const addVideo = () => {
  makeEdit(() => (piece.video = videoPlaceFor()));
  videoOpen = true;
  redraw();
  refreshPanel();
};

const sectionVideo = o => {
  const n = piece.video ? clipStarts(o).filter(q => q.e?.clip).length : 0;
  return fold(
    's-video',
    'Video',
    piece.video
      ? clipChooser(clipStarts(o), 'sv')
      : '<p>If you have video for this piece, clips can start with its sections and cues.</p><div class="acts"><button id="sv-add">Add a video</button></div>',
    { open: !!piece.video, note: piece.video ? (n === 1 ? '1 clip' : `${n} clips`) : 'Optional' },
  );
};
const bindSectionVideo = o => {
  if (piece.video) bindClipChooser(clipStarts(o), 'sv');
  else $('sv-add').onclick = addVideo;
};
const cueVideo = e => (piece.video ? clipChooser([{ e, t: e.t, label: 'Clip that starts here' }], 'cv') : '');
const bindCueVideo = e => piece.video && bindClipChooser([{ e, t: e.t }], 'cv');

const pieceVideo = () =>
  fold(
    'p-vid',
    'Video',
    piece.video
      ? textField(
          'p-video',
          'Folder',
          piece.video,
          'autocapitalize="off" autocorrect="off" spellcheck="false"',
          `Write it as owner/repo/folder. It's on the repo's ${Clips.BRANCH} branch.`,
        ) +
          `<p>Tap a section to choose its clips.</p><div class="acts">${uploadLink()}<button id="p-novideo" class="danger">Remove the video</button></div>`
      : '<p>Clips can start with sections and cues, and play above the score.</p><div class="acts"><button id="p-addvideo">Add a video</button></div>',
    { open: !!piece.video, note: piece.video ? '' : 'Optional' },
  );
const bindPieceVideo = () => {
  if (!piece.video) {
    $('p-addvideo').onclick = addVideo;
    return;
  }
  $('p-video').onchange = x => {
    const v = x.target.value.trim();
    if (Clips.place(v)) makeEdit(() => (piece.video = v));
    else showMessage('Write it as owner/repo/folder');
    refreshPanel();
  };
  $('p-novideo').onclick = () => {
    makeEdit(() => {
      delete piece.video;
      for (const e of piece.ev) delete e.clip;
    });
    refreshPanel();
  };
};
