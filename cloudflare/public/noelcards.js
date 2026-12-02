/* Cartes de Noël : hotte (tirage avec les flocons), ma carte (photo), animation du 25 décembre, et l'écran de l'administrateur.
   Chargé à la demande depuis app.js ; reçoit les outils de l'appli (api, toast, safe, ask, render…) dans « ctx ». */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REDUCED = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

  /** Redimensionne une image choisie sur le téléphone et la renvoie en JPEG (base64 sans préfixe) de moins de 250 Ko. */
  /** Redimensionne et compresse une image choisie sur le téléphone en JPEG (base64 sans préfixe) de moins de `limit` caractères : on réduit d'abord la qualité, puis la taille, jusqu'à ce que ça passe. Toute photo, même énorme, est acceptée. */
  async function jpegFrom(file, max = 800, limit = 320000) {
    const img = await new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => no(new Error('Image illisible : essaie une autre photo')); im.src = u; });
    for (const side of [max, max * 0.8, max * 0.64, max * 0.5, max * 0.4, max * 0.3]) {
      const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.85, 0.75, 0.65, 0.55, 0.45, 0.35]) { const d = c.toDataURL('image/jpeg', q); if (!d.startsWith('data:image/jpeg')) throw new Error('Ce navigateur ne sait pas compresser en JPEG : essaie un autre navigateur'); const b64 = d.split(',')[1]; if (b64.length <= limit) return b64; }
    }
    throw new Error('Image trop lourde, même compressée : essaie une autre photo');
  }
  /** ZIP sans compression (les JPEG sont déjà compressés) : [{ name, bytes: Uint8Array }] -> Blob. */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.bytes), sz = f.bytes.length;
      const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.bytes);
      const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name); off += 30 + name.length + sz;
    }
    const csz = central.reduce((t, x) => t + x.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
  const fileName = (name, uid) => (String(name || 'joueur').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'joueur') + '-photo' + (uid ? '-' + uid : '') + '.jpg';
  const tile = (c, extra = '') => `<div class="nc-card ${c.isNew ? 'new' : ''} ${extra}"><div class="nc-img ${c.image ? '' : 'noimg'}" ${c.image ? `style="background-image:url('${esc(c.image)}')"` : ''}>${c.image ? '' : `<span>${esc((c.title || '?').slice(0, 2))}</span>`}</div><b>${esc(c.title)}</b>${c.isNew ? '<i>Nouvelle</i>' : ''}</div>`;

  /** Blocs affichés sous le calendrier : hotte, album, ma carte. */
  async function mount(el, ctx) {
    if (!el) return;
    const { api, toast, safe } = ctx;
    let h;
    try { h = await api('/noel/hotte'); } catch { el.innerHTML = ''; return; }
    el.innerHTML = `
      <div class="nl-game nc-block"><div><b>La hotte</b><span>${h.cost} flocons le tirage : une carte de Noël au hasard parmi ${h.pool}. Tu en as ${h.owned} différente${h.owned > 1 ? 's' : ''}.</span></div><span class="nc-btns"><button class="ic-go" data-n="1" ${h.flocons >= h.cost ? '' : 'disabled'}>Tirer</button><button class="ic-go" data-n="5" ${h.flocons >= h.cost * 5 ? '' : 'disabled'}>× 5</button></span></div>
      <p class="mut nc-fl">${ctx.fmt ? ctx.fmt(h.flocons) : h.flocons} flocon${h.flocons > 1 ? 's' : ''} disponible${h.flocons > 1 ? 's' : ''}${h.flocons >= h.cost * 5 ? '' : ''}</p>
      <div class="nl-game nc-block"><div><b>Album de Noël</b><span>Le renne, le sapin, la sainte famille et Noah. Complète-le pour la récompense.</span></div><button class="ic-go" id="nc-alb">Voir</button></div>
`;
    el.querySelector('#nc-alb').onclick = () => ctx.go('albums');
    el.querySelectorAll('[data-n]').forEach(draw => draw.onclick = safe(async () => {
      const n = +draw.dataset.n;
      el.querySelectorAll('[data-n]').forEach(x => { x.disabled = true; }); const r = await api('/noel/hotte', { n }); ctx.refreshMe?.();
      const m = document.querySelector('#modal'); m.hidden = false;
      m.innerHTML = `<div class="recapsheet nl-reveal" role="dialog" aria-label="Hotte"><small class="nl-kick">LA HOTTE · LIVRAISON</small><div class="nc-grid">${r.cards.map(c => tile(c)).join('')}</div><p class="mut" style="text-align:center">Il te reste ${r.flocons} flocon${r.flocons > 1 ? 's' : ''}.</p><button class="ic-go" id="nc-x" style="width:100%">Merci, patron</button></div>`;
      m.querySelector('#nc-x').onclick = () => { m.hidden = true; m.innerHTML = ''; ctx.render(); };
    }));
  }


  /** Bloc « Surprise de Noël » : envoi facultatif d'une photo, validée par l'administrateur. Le but (les cartes) n'est jamais annoncé aux joueurs. */
  async function photo(el, ctx) {
    if (!el) return;
    const { api, toast, safe } = ctx;
    let p; try { p = await api('/noel/photo'); } catch { el.innerHTML = ''; return; }
    if (!p.sent && !p.open) { el.innerHTML = ''; return; }                               // date limite passée et rien envoyé : le bloc disparaît
    const until = new Date(p.until).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
    const initial = esc((ctx.name || '?').slice(0, 1).toUpperCase());
    const head = '<h3>Surprise de Noël</h3>';
    if (p.sent) {
      const st = { pending: ['w', 'En attente de validation', 'Ta photo est bien arrivée. Le Père Noël l\'examine d\'un air grave. La surprise reste une surprise, et toi aussi.'],
        accepted: ['ok', 'Photo acceptée', 'Tu es officiellement utile, une fois dans l\'année. Tu sauras pourquoi plus tard, comme tout le monde.'],
        refused: ['no', 'Photo refusée', `Raison : ${esc(p.reason || 'photo non retenue')}. Le Père Noël a pourtant de bons yeux. ${p.open ? 'Envoies-en une autre, ou laisse tomber : il ne t\'en voudra pas, ou si peu.' : 'Il est trop tard pour en envoyer une autre.'}`] }[p.status] || ['w', 'En attente de validation', ''];
      el.innerHTML = `<div class="pq pq-state" id="pq">${head}<div class="pq-pv"><div class="pq-ph"><span>${initial}</span></div><div><span class="pq-st ${st[0]}">${st[1]}</span><p class="pq-tip" style="margin:8px 0 0">${st[2]}</p></div></div>
        <div class="pq-two">${p.open && p.status !== 'accepted' ? `<label class="pq-btn ${p.status === 'refused' ? 'main' : ''}">${p.status === 'refused' ? 'Envoyer une autre photo' : 'Remplacer ma photo'}<input type="file" accept="image/*" id="pq-file" hidden></label>` : ''}<button class="pq-btn" id="pq-del">${p.status === 'refused' ? 'Laisser tomber' : 'Retirer ma photo'}</button></div>
        ${p.open && p.status !== 'accepted' ? `<p class="pq-m" style="margin:10px 0 0">Les mêmes conditions s'appliquent à la nouvelle photo.</p>` : ''}</div>`;
      el.querySelector('#pq-del').onclick = safe(async () => { if (!(await ctx.ask('Retirer ta photo ?', [], { text: 'Elle est effacée du serveur, sans préavis ni remords.', ok: 'Retirer' }))) return; await api('/noel/photo/delete', {}); toast('Photo retirée', 'ok'); photo(el, ctx); });
      const f = el.querySelector('#pq-file'); if (f) f.onchange = safe(async e => { const file = e.target.files[0]; if (!file) return; if (!(await ctx.ask('Envoyer cette photo ?', [], { text: 'J\'accepte que le Père Noël garde ma photo au chaud et la retouche sans scrupules. Seul le résultat, jamais ma photo d\'origine, pourra être montré aux autres joueurs, si l\'administrateur le valide.', ok: 'J\'accepte et j\'envoie' }))) { e.target.value = ''; return; } await api('/noel/photo', { data: await jpegFrom(file, 1000, 900000), consent: true }); toast('Photo envoyée', 'ok'); photo(el, ctx); });
      return;
    }
    el.innerHTML = `<div class="pq" id="pq">${head}
      <p>Le Père Noël prépare quelque chose et il lui manque une tête. La tienne ferait l'affaire, faute de mieux. Si tu veux participer, envoie-lui une photo de toi.</p>
      <p class="pq-m">C'est facultatif. Ceux qui n'envoient rien ne seront pas fichés. Pas plus que d'habitude.</p>
      <div class="pq-pv"><div class="pq-ph" id="pq-ph"><span>${initial}</span></div><div class="pq-tip">Visage de face, bien éclairé, sans lunettes de soleil. Les photos de dos n'ont trompé personne, jamais.</div></div>
      <label class="pq-chk"><input type="checkbox" id="pq-ok"><span>J'accepte que le Père Noël garde ma photo au chaud et la retouche sans scrupules. Seul le résultat, jamais ma photo d'origine, pourra être montré aux autres joueurs, si l'administrateur le valide. Je peux la retirer à tout moment.</span></label>
      <div class="pq-two"><label class="pq-btn">Choisir une photo<input type="file" accept="image/*" id="pq-file" hidden></label><button class="pq-btn main" id="pq-send" disabled>Envoyer</button></div>
      <p class="pq-m" style="margin:10px 0 0">Les autres joueurs ne verront jamais ta photo d'origine. Seul l'administrateur la voit, et il a l'air fiable.</p>
      <p class="pq-m" style="margin:6px 0 0">Date limite : <b>${esc(until)}, à minuit</b>. Après, le Père Noël ferme boutique et ne rouvre pas.</p></div>`;
    let data = null; const send = el.querySelector('#pq-send'), ok = el.querySelector('#pq-ok'), upd = () => { send.disabled = !(data && ok.checked); };
    ok.onchange = upd;
    el.querySelector('#pq-file').onchange = safe(async e => { const file = e.target.files[0]; if (!file) return; data = await jpegFrom(file, 1000, 900000); const ph = el.querySelector('#pq-ph'); ph.style.backgroundImage = `url(data:image/jpeg;base64,${data})`; ph.classList.add('has'); upd(); });
    send.onclick = safe(async () => { send.disabled = true; await api('/noel/photo', { data, consent: true }); toast('Photo envoyée', 'ok'); photo(el, ctx); });
  }

  /** Animation du 25 décembre : le Petit Jésus descend du ciel, tout le monde reçoit sa carte. preview = true : pas de cadeau, seulement l'animation (administrateur). */
  function gift(ctx, opts = {}) {
    const { api, toast, safe } = ctx;
    return new Promise(done => {
      const o = document.createElement('div'); o.className = 'nc-gift' + (REDUCED() ? ' calm' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Le 25 décembre');
      o.innerHTML = `<div class="nc-sky"></div><div class="nc-stars"></div><div class="nc-beam"></div>
        <div class="nc-descent"><div class="nc-halo"></div><div class="nc-gcard" id="nc-gcard"><div class="nc-img noimg"><span>25</span></div><b>Le Petit Jésus de l'entreprise</b></div></div>
        <div class="nc-copy"><small>25 DÉCEMBRE · 18 H 00</small><h2>Il descend du ciel.</h2><p>Il remet une carte à chaque employé, puis repart sans avoir émargé. Le service des ressources humaines a ouvert un dossier. Il n'a jamais été refermé.</p></div>
        <button class="ic-go nc-take" id="nc-take" hidden>Récupérer ma carte</button>`;
      document.body.append(o); document.body.classList.add('noscroll');
      const close = () => { o.remove(); document.body.classList.remove('noscroll'); done(); };
      const btn = o.querySelector('#nc-take');
      setTimeout(() => { btn.hidden = false; }, REDUCED() ? 300 : 4200);
      btn.onclick = safe(async () => {
        btn.disabled = true;
        if (opts.preview) { toast('Aperçu : aucune carte donnée', 'ok'); return close(); }
        try { const r = await api('/noel/gift', opts.day ? { day: opts.day } : {}); ctx.refreshMe?.();
          const c = r.card; o.querySelector('.nc-descent').innerHTML = `<div class="nc-gcard got">${c.image ? `<div class="nc-img" style="background-image:url('${esc(c.image)}')"></div>` : '<div class="nc-img noimg"><span>25</span></div>'}<b>${esc(c.title)}</b><i>Nouvelle · légendaire</i></div>`;
          o.querySelector('.nc-copy').innerHTML = '<small>CARTE AJOUTÉE À TA COLLECTION</small><h2>Merci, patron.</h2><p>Elle est à toi, comme celle de tous les autres. Ne la vends pas : elle ne vaut rien, par construction.</p>';
          btn.textContent = 'Fermer'; btn.disabled = false; btn.onclick = close;
        } catch (e) { toast(e.message); close(); }
      });
    });
  }

  /** Écran de l'administrateur : images de l'album, photos des joueurs et création de leurs cartes. */
  let photoTab = 'pending';
  async function admin(box, ctx) {
    const { api, toast, safe } = ctx;
    const d = await api('/noel/photos-admin');
    const cnt = { pending: 0, accepted: 0, refused: 0 }; d.photos.forEach(p => { cnt[p.status] = (cnt[p.status] || 0) + 1; });
    const when = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const shown = d.photos.filter(p => p.status === photoTab);
    const stLabel = { pending: 'En attente', accepted: 'Acceptée', refused: 'Refusée' };
    const rows = shown.map(p => `<div class="nc-prow" data-uid="${p.uid}">
      <div class="nc-phead"><b>${esc(p.name)}</b><small>${when(p.ts)}</small></div>
      <div class="nc-pbody"><div class="nc-thumb" data-photo="${p.uid}" data-name="${esc(p.name)}">Photo…</div><div class="nc-pform"><span class="pq-st ${{ pending: 'w', accepted: 'ok', refused: 'no' }[p.status]}">${stLabel[p.status]}${p.status === 'refused' && p.reason ? ' · ' + esc(p.reason) : ''}</span>
        ${p.status === 'accepted' ? `<input type="text" class="nc-t" placeholder="Titre de l'article" maxlength="80" value="${esc(p.card?.title || '')}"><textarea class="nc-x" rows="5" placeholder="Article complet (collé depuis l'IA)">${esc(p.card?.extract || '')}</textarea>
          <div class="row"><label class="plain nc-file" style="flex:1">${p.card?.image ? 'Remplacer le dessin' : 'Dessin final (JPEG)'}<input type="file" accept="image/*" class="nc-art" hidden></label><button class="nc-save" style="flex:1">${p.card ? 'Mettre à jour' : 'Créer la carte'}</button></div>
          ${p.card ? '<button class="plain nc-rm" style="width:100%;margin-top:8px">Supprimer la carte</button>' : ''}<button class="plain nc-back" style="width:100%;margin-top:8px">Remettre en attente</button>`
        : `<div class="pq-rs">${d.reasons.map(r => `<span data-r="${esc(r)}">${esc(r)}</span>`).join('')}</div><div class="row"><button class="nc-acc" style="flex:1">Accepter</button><button class="plain nc-ref" style="flex:1">Refuser</button></div>`}
      </div></div></div>`).join('');
    box.innerHTML = `<div class="panel nc-admin"><h3 style="margin:0 0 6px">Noël : cartes</h3>
      <p class="mut" style="margin:0 0 10px;font-size:12.5px">Tout reste invisible pour les joueurs tant que l'événement est réservé à ton compte.</p>
      <div class="row"><button class="plain" id="nc-prev" style="flex:1">Voir l'animation du 25</button><button class="plain" id="nc-give" style="flex:1">Recevoir la carte du 25</button></div>
      <button class="plain" id="nc-reset" style="width:100%;margin-top:8px">Reprendre le cadeau du 25 (pour le revoir)</button>
      <h4 class="nc-h">Album de Noël : dessins des cartes</h4>
      <div class="nc-base">${d.base.map(b => `<label class="nc-b ${b.art ? 'ok' : ''}"><span>${esc(b.title)}</span><small>${b.art ? 'dessin en place' : 'sans dessin'}</small><input type="file" accept="image/*" data-art="${b.id}" hidden></label>`).join('')}</div>
      <h4 class="nc-h">Photos des joueurs (${d.photos.length})</h4>
      <p class="mut" style="margin:0 0 8px;font-size:12.5px">Visibles par toi seul. Date limite d'envoi : ${new Date(d.until).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}, minuit. Envoi : <b>${d.open ? 'ouvert' : 'fermé'}</b>.</p>
      <button class="plain" id="nc-popen" style="width:100%;margin-bottom:10px">${d.open ? 'Fermer l\'envoi de photos' : 'Rouvrir l\'envoi de photos'}</button>
      <button class="plain" id="nc-zip" style="width:100%;margin-bottom:10px" ${shown.length ? '' : 'disabled'}>Tout télécharger (.zip)</button>
      <div class="pq-tabs">${['pending', 'accepted', 'refused'].map(k => `<button data-pt="${k}" class="${k === photoTab ? 'on' : ''}">${{ pending: 'En attente', accepted: 'Acceptées', refused: 'Refusées' }[k]} (${cnt[k] || 0})</button>`).join('')}</div>
      ${rows || '<p class="mut">Aucune photo dans cet onglet.</p>'}
      ${d.orphans.length ? `<p class="mut" style="font-size:12.5px">Cartes sans photo : ${d.orphans.map(o => esc(o.title)).join(', ')}.</p>` : ''}</div>`;
    box.querySelector('#nc-prev').onclick = () => gift(ctx, { preview: true });
    box.querySelector('#nc-give').onclick = safe(async () => { try { await gift(ctx, { day: 25 }); } finally { ctx.render?.(); } });
    box.querySelector('#nc-reset').onclick = safe(async () => { await api('/noel/gift/reset', {}); toast('Cadeau du 25 remis à zéro', 'ok'); });
    box.querySelectorAll('[data-art]').forEach(i => i.onchange = safe(async e => { const f = e.target.files[0]; if (!f) return; await api('/noel/card-art', { id: +i.dataset.art, data: await jpegFrom(f, 640) }); toast('Dessin enregistré', 'ok'); admin(box, ctx); }));
    const blobs = new Map();   // uid -> { blob, name }
    const grab = async uid => { if (blobs.has(uid)) return blobs.get(uid); const r = await fetch('/api/noel/photo-img/' + uid, { headers: { Authorization: 'Bearer ' + ctx.token() } }); if (!r.ok) throw new Error('Photo introuvable'); const blob = await r.blob(); blobs.set(uid, blob); return blob; };
    box.querySelectorAll('[data-photo]').forEach(async th => {
      try { const blob = await grab(th.dataset.photo), u = URL.createObjectURL(blob), fn = esc(fileName(th.dataset.name, ''));
        th.innerHTML = `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Photo envoyée"></a><div class="nc-dl"><a class="pq-btn" href="${u}" download="${fn}">Télécharger</a><a class="pq-btn" href="${u}" target="_blank" rel="noopener">Agrandir</a></div>`;
      } catch { th.textContent = 'Photo introuvable'; }
    });
    const zipBtn = box.querySelector('#nc-zip');
    if (zipBtn) zipBtn.onclick = safe(async () => {
      const list = d.photos.filter(p => p.status === photoTab); if (!list.length) return toast('Aucune photo dans cet onglet');
      zipBtn.disabled = true; zipBtn.textContent = 'Préparation…';
      try { const files = []; for (const p of list) { const blob = await grab(p.uid); files.push({ name: fileName(p.name, p.uid), bytes: new Uint8Array(await blob.arrayBuffer()) }); }
        const u = URL.createObjectURL(makeZip(files)), a = document.createElement('a'); a.href = u; a.download = `photos-noel-${photoTab}.zip`; document.body.append(a); a.click(); a.remove(); toast(`${files.length} photo${files.length > 1 ? 's' : ''} téléchargée${files.length > 1 ? 's' : ''}`, 'ok');
      } finally { zipBtn.disabled = false; zipBtn.textContent = 'Tout télécharger (.zip)'; }
    });
    box.querySelector('#nc-popen').onclick = safe(async () => { await api('/noel/photos-open', { open: !d.open }); toast(d.open ? 'Envoi de photos fermé' : 'Envoi de photos rouvert', 'ok'); admin(box, ctx); });
    box.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { photoTab = b.dataset.pt; admin(box, ctx); });
    box.querySelectorAll('.nc-prow').forEach(row => {
      const uid = +row.dataset.uid; let art, reason = '';
      row.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { reason = reason === c.dataset.r ? '' : c.dataset.r; row.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x.dataset.r === reason)); const rf = row.querySelector('.nc-ref'); if (rf) rf.textContent = reason ? 'Refuser · ' + reason.toLowerCase() : 'Refuser'; });
      const acc = row.querySelector('.nc-acc'); if (acc) acc.onclick = safe(async () => { await api('/noel/photo-review', { uid, decision: 'accept' }); toast('Photo acceptée', 'ok'); admin(box, ctx); });
      const ref = row.querySelector('.nc-ref'); if (ref) ref.onclick = safe(async () => { await api('/noel/photo-review', { uid, decision: 'refuse', reason }); toast('Photo refusée', 'ok'); admin(box, ctx); });
      const back = row.querySelector('.nc-back'); if (back) back.onclick = safe(async () => { await api('/noel/photo-review', { uid, decision: 'pending' }); admin(box, ctx); });
      if (!row.querySelector('.nc-art')) return;
      row.querySelector('.nc-art').onchange = safe(async e => { const f = e.target.files[0]; if (!f) return; art = await jpegFrom(f, 640); toast('Dessin prêt : clique sur Créer / Mettre à jour', 'ok'); });
      row.querySelector('.nc-save').onclick = safe(async () => { await api('/noel/pcard', { uid, title: row.querySelector('.nc-t').value, extract: row.querySelector('.nc-x').value, ...(art ? { data: art } : {}) }); toast('Carte enregistrée', 'ok'); admin(box, ctx); });
      const rm = row.querySelector('.nc-rm'); if (rm) rm.onclick = safe(async () => { if (!(await ctx.ask('Supprimer cette carte ?', [], { text: 'Elle disparaît des collections.', ok: 'Supprimer' }))) return; await api('/noel/pcard', { uid, remove: true }); toast('Carte supprimée', 'ok'); admin(box, ctx); });
    });
  }
  window.NoelCards = { mount, photo, gift, admin, jpegFrom, makeZip, fileName };
})();
