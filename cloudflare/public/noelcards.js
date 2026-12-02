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
      el.innerHTML = `<div class="pq pq-state" id="pq">${head}<div class="pq-pv"><div class="pq-ph"><span>${initial}</span></div><div><span class="pq-st ${stu[0]}">${st[1]}</span><p class="pq-tip" style="margin:8px 0 0">${st[2]}</p></div></div>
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
  // ───── Administrateur : atelier des cartes de joueurs (liste → fiche d'un joueur en trois étapes) et album ─────
  const blobs = new Map();   // photos déjà téléchargées (uid -> Blob)
  async function photoBlob(ctx, uid) {
    if (blobs.has(uid)) return blobs.get(uid);
    const r = await fetch('/api/noel/photo-img/' + uid, { headers: { Authorization: 'Bearer ' + ctx.token() } });
    if (!r.ok) throw new Error('Photo introuvable');
    const b = await r.blob(); blobs.set(uid, b); return b;
  }
  const FILTERS = [['validate', 'À valider'], ['create', 'À créer'], ['done', 'Terminées'], ['refused', 'Refusées']];
  const phaseOf = p => p.status === 'pending' ? 'validate' : p.status === 'refused' ? 'refused' : (p.card ? 'done' : 'create');
  const PHASE_CHIP = { validate: ['w', 'À valider'], create: ['ok', 'À créer'], done: ['ok', 'Carte créée'], refused: ['no', 'Refusée'] };
  const st = { filter: null, uid: null, order: [] };
  const when = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const cardPreview = (title, atk, def, img, ph = '') => `<div class="stu-card"><div class="stu-card-img ${img ? '' : 'noimg'}" ${img ? `style="background-image:url('${esc(img)}')"` : ''}>${img ? '' : `<span>${esc(ph || '?')}</span>`}</div><b>${esc(title || 'Titre de la carte')}</b><div class="stu-card-st"><span>ATK <i>${esc(atk ?? '?')}</i></span><span>DEF <i>${esc(def ?? '?')}</i></span></div><small>Ultra rare</small></div>`;

  async function studio(box, ctx) {
    const { api, toast, safe } = ctx;
    const d = await api('/noel/photos-admin');
    const counts = { validate: 0, create: 0, done: 0, refused: 0 }; d.photos.forEach(p => { counts[phaseOf(p)]++; });
    if (!st.filter) st.filter = counts.validate ? 'validate' : counts.create ? 'create' : 'validate';
    const again = () => studio(box, ctx);
    const thumbs = el => el.querySelectorAll('[data-sth]').forEach(async t => { try { const u = URL.createObjectURL(await photoBlob(ctx, t.dataset.sth)); t.style.backgroundImage = `url(${u})`; t.textContent = ''; } catch { /* pas de miniature */ } });

    // ── fiche d'un joueur ──
    if (st.uid != null) {
      const p = d.photos.find(x => x.uid === st.uid);
      if (!p) { st.uid = null; return again(); }
      const idx = st.order.indexOf(p.uid), prev = idx > 0 ? st.order[idx - 1] : null, next = idx >= 0 && idx < st.order.length - 1 ? st.order[idx + 1] : null, ok = p.status === 'accepted';
      box.innerHTML = `<div class="stu">
        <div class="stu-bar"><button class="plain" id="st-back">‹ Liste</button><b>${esc(p.name)}</b><span class="stu-nav"><button class="plain" id="st-prev" ${prev == null ? 'disabled' : ''} aria-label="Joueur précédent">‹</button><button class="plain" id="st-next" ${next == null ? 'disabled' : ''} aria-label="Joueur suivant">›</button></span></div>
        <section class="stu-step"><h4><i>1</i> Photo reçue <span class="pq-st ${PHASE_CHIP[phaseOf(p)][0]}">${PHASE_CHIP[phaseOf(p)][1]}${p.status === 'refused' && p.reason ? ' · ' + esc(p.reason) : ''}</span></h4>
          <div class="stu-photo" id="st-photo">Chargement…</div><small class="mut">Envoyée ${when(p.ts)}. Visible par toi seul.</small>
          ${ok ? '<button class="plain stu-wide" id="st-back2">Remettre en attente</button>' : `<div class="pq-rs">${d.reasons.map(r => `<span data-r="${esc(r)}">${esc(r)}</span>`).join('')}</div><div class="row"><button id="st-acc" style="flex:1">Accepter</button><button class="plain" id="st-ref" style="flex:1">Refuser</button></div>`}
        </section>
        <section class="stu-step ${ok ? '' : 'off'}"><h4><i>2</i> Image retravaillée</h4>
          ${ok ? `<p class="mut">Envoie ici le résultat de ton IA (portrait en thème de Noël). Elle sera enregistrée avec la carte.</p><div class="stu-art" id="st-art">${p.card?.image ? `<img src="${esc(p.card.image)}" alt="Image actuelle">` : '<span>Aucune image</span>'}</div><label class="plain stu-wide stu-file" id="st-artbtn">${p.card?.image ? 'Remplacer l\'image' : 'Choisir l\'image retravaillée'}<input type="file" accept="image/*" id="st-artfile" hidden></label>` : '<p class="mut">Accepte d\'abord la photo.</p>'}
        </section>
        <section class="stu-step ${ok ? '' : 'off'}"><h4><i>3</i> Carte</h4>
          ${ok ? `<div id="st-prev-card">${cardPreview(p.card?.title, p.card?.atk, p.card?.def, p.card?.image, (p.name || '?').slice(0, 2))}</div>
          <label class="fld">Titre<input id="st-t" type="text" maxlength="80" value="${esc(p.card?.title || '')}" placeholder="Bob de l'Atelier"></label>
          <div class="stu-two"><label class="fld">Attaque<input id="st-atk" type="number" inputmode="numeric" min="0" max="15000" value="${esc(p.card?.atk ?? '')}" placeholder="8000"></label><label class="fld">Défense<input id="st-def" type="number" inputmode="numeric" min="0" max="15000" value="${esc(p.card?.def ?? '')}" placeholder="7500"></label></div>
          <small class="mut">Carte ultra rare : 7 000 à 9 000 d'habitude. Laisse vide pour des valeurs calculées d'après le titre.</small>
          <label class="fld">Description (article)<textarea id="st-x" rows="6" placeholder="Article complet, collé depuis l'IA">${esc(p.card?.extract || '')}</textarea></label>
          <button id="st-save" class="stu-wide">${p.card ? 'Mettre à jour la carte' : 'Créer la carte'}</button>
          ${p.card ? '<button class="plain stu-wide" id="st-del">Supprimer la carte</button>' : ''}` : '<p class="mut">Accepte d\'abord la photo.</p>'}
        </section></div>`;
      box.querySelector('#st-back').onclick = () => { st.uid = null; again(); };
      box.querySelector('#st-prev').onclick = () => { st.uid = prev; again(); };
      box.querySelector('#st-next').onclick = () => { st.uid = next; again(); };
      photoBlob(ctx, p.uid).then(b => { const u = URL.createObjectURL(b), fn = esc(fileName(p.name, '')); box.querySelector('#st-photo').innerHTML = `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Photo de ${esc(p.name)}"></a><div class="stu-dl"><a class="pq-btn" href="${u}" download="${fn}">Télécharger</a><a class="pq-btn" href="${u}" target="_blank" rel="noopener">Agrandir</a></div>`; }).catch(() => { box.querySelector('#st-photo').textContent = 'Photo introuvable'; });
      let reason = '';
      box.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { reason = reason === c.dataset.r ? '' : c.dataset.r; box.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x.dataset.r === reason)); const rf = box.querySelector('#st-ref'); if (rf) rf.textContent = reason ? 'Refuser · ' + reason.toLowerCase() : 'Refuser'; });
      const acc = box.querySelector('#st-acc'); if (acc) acc.onclick = safe(async () => { await api('/noel/photo-review', { uid: p.uid, decision: 'accept' }); toast('Photo acceptée : passe à l\'étape 2', 'ok'); st.filter = 'create'; again(); });
      const ref = box.querySelector('#st-ref'); if (ref) ref.onclick = safe(async () => { await api('/noel/photo-review', { uid: p.uid, decision: 'refuse', reason }); toast('Photo refusée', 'ok'); st.uid = next; st.filter = next == null ? 'refused' : 'validate'; again(); });   // on enchaîne sur le joueur suivant à valider, ou on revient à la liste des refusées
      const back = box.querySelector('#st-back2'); if (back) back.onclick = safe(async () => { await api('/noel/photo-review', { uid: p.uid, decision: 'pending' }); st.filter = 'validate'; again(); });
      if (ok) {
        let art = null;
        const live = () => { box.querySelector('#st-prev-card').innerHTML = cardPreview(box.querySelector('#st-t').value, box.querySelector('#st-atk').value || p.card?.atk, box.querySelector('#st-def').value || p.card?.def, art ? 'data:image/jpeg;base64,' + art : p.card?.image, (p.name || '?').slice(0, 2)); };
        ['#st-t', '#st-atk', '#st-def'].forEach(sel => box.querySelector(sel).oninput = live);
        box.querySelector('#st-artfile').onchange = safe(async e => { const f = e.target.files[0]; if (!f) return; art = await jpegFrom(f, 1024, 880000); box.querySelector('#st-art').innerHTML = `<img src="data:image/jpeg;base64,${art}" alt="Nouvelle image">`; box.querySelector('#st-artbtn').firstChild.textContent = 'Changer l\'image'; toast('Image prête : elle sera enregistrée avec la carte (étape 3)', 'ok'); live(); });
        box.querySelector('#st-save').onclick = safe(async () => {
          const title = box.querySelector('#st-t').value.trim(); if (title.length < 2) return toast('Donne un titre à la carte');
          await api('/noel/pcard', { uid: p.uid, title, extract: box.querySelector('#st-x').value, atk: box.querySelector('#st-atk').value, def: box.querySelector('#st-def').value, ...(art ? { data: art } : {}) });
          toast(p.card ? 'Carte mise à jour' : 'Carte créée', 'ok'); again();
        });
        const del = box.querySelector('#st-del'); if (del) del.onclick = safe(async () => { if (!(await ctx.ask('Supprimer cette carte ?', [], { text: 'Elle disparaît des collections.', ok: 'Supprimer' }))) return; await api('/noel/pcard', { uid: p.uid, remove: true }); toast('Carte supprimée', 'ok'); again(); });
      }
      return;
    }

    // ── liste ──
    const list = d.photos.filter(p => phaseOf(p) === st.filter);
    box.innerHTML = `<div class="stu">
      <div class="stu-head"><h3>Cartes de joueurs</h3><p class="mut">${d.photos.length} photo${d.photos.length > 1 ? 's' : ''} reçue${d.photos.length > 1 ? 's' : ''} · ${counts.validate} à valider · ${counts.create} à créer · ${counts.done} terminée${counts.done > 1 ? 's' : ''}</p></div>
      <div class="pq-tabs stu-tabs">${FILTERS.map(([k, l]) => `<button data-f="${k}" class="${k === st.filter ? 'on' : ''}">${l} (${counts[k]})</button>`).join('')}</div>
      <div class="stu-list">${list.map(p => `<button class="stu-row" data-uid="${p.uid}"><span class="stu-th" data-sth="${p.uid}">${esc((p.name || '?').slice(0, 1))}</span><span class="stu-tx"><b>${esc(p.name)}</b><small>${when(p.ts)}${p.card ? ' · ' + esc(p.card.title) : ''}</small></span><span class="pq-st ${PHASE_CHIP[phaseOf(p)][0]}">${PHASE_CHIP[phaseOf(p)][1]}</span></button>`).join('') || '<p class="mut stu-empty">Rien dans cette liste.</p>'}</div>
      <button class="plain stu-wide" id="st-zip" ${list.length ? '' : 'disabled'}>Tout télécharger (.zip) · ${esc(FILTERS.find(f => f[0] === st.filter)[1].toLowerCase())}</button>
      <details class="stu-opts"><summary>Réglages de l'envoi</summary><p class="mut">Date limite d'envoi : ${new Date(d.until).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}, minuit. Envoi : <b>${d.open ? 'ouvert' : 'fermé'}</b>.</p><button class="plain stu-wide" id="st-open">${d.open ? 'Fermer l\'envoi de photos' : 'Rouvrir l\'envoi de photos'}</button></details></div>`;
    thumbs(box);
    box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { st.filter = b.dataset.f; again(); });
    box.querySelectorAll('.stu-row').forEach(b => b.onclick = () => { st.uid = +b.dataset.uid; st.order = list.map(x => x.uid); again(); });
    box.querySelector('#st-open').onclick = safe(async () => { await api('/noel/photos-open', { open: !d.open }); toast(d.open ? 'Envoi de photos fermé' : 'Envoi de photos rouvert', 'ok'); again(); });
    box.querySelector('#st-zip').onclick = safe(async () => {
      const b = box.querySelector('#st-zip'), label = b.textContent; b.disabled = true; b.textContent = 'Préparation…';
      try { const files = []; for (const p of list) files.push({ name: fileName(p.name, p.uid), bytes: new Uint8Array(await (await photoBlob(ctx, p.uid)).arrayBuffer()) });
        const u = URL.createObjectURL(makeZip(files)), a = document.createElement('a'); a.href = u; a.download = `photos-noel-${st.filter}.zip`; document.body.append(a); a.click(); a.remove(); toast(`${files.length} photo${files.length > 1 ? 's' : ''} téléchargée${files.length > 1 ? 's' : ''}`, 'ok');
      } finally { b.disabled = false; b.textContent = label; }
    });
  }

  /** Album de Noël (dessins des cartes) et cadeau du 25 décembre. */
  async function album(box, ctx) {
    const { api, toast, safe } = ctx;
    const d = await api('/noel/photos-admin');
    box.innerHTML = `<div class="stu"><div class="stu-head"><h3>Album de Noël et cadeau du 25</h3><p class="mut">Les dessins des cartes de l'album, et l'animation du 25 décembre.</p></div>
      <section class="stu-step"><h4>Dessins des cartes de l'album</h4><div class="nc-base">${d.base.map(b => `<label class="nc-b ${b.art ? 'ok' : ''}"><span>${esc(b.title)}</span><small>${b.art ? 'dessin en place' : 'sans dessin'}</small><input type="file" accept="image/*" data-art="${b.id}" hidden></label>`).join('')}</div></section>
      <section class="stu-step"><h4>Animation du 25 décembre</h4><div class="row"><button class="plain" id="nc-prev" style="flex:1">Voir l'animation</button><button class="plain" id="nc-give" style="flex:1">Recevoir la carte</button></div><button class="plain stu-wide" id="nc-reset">Reprendre le cadeau (pour le revoir)</button></section></div>`;
    box.querySelector('#nc-prev').onclick = () => gift(ctx, { preview: true });
    box.querySelector('#nc-give').onclick = safe(async () => { try { await gift(ctx, { day: 25 }); } finally { ctx.render?.(); } });
    box.querySelector('#nc-reset').onclick = safe(async () => { await api('/noel/gift/reset', {}); toast('Cadeau du 25 remis à zéro', 'ok'); });
    box.querySelectorAll('[data-art]').forEach(i => i.onchange = safe(async e => { const f = e.target.files[0]; if (!f) return; await api('/noel/card-art', { id: +i.dataset.art, data: await jpegFrom(f, 1024, 880000) }); toast('Dessin enregistré', 'ok'); album(box, ctx); }));
  }
  /** Compteurs pour la navigation de l'administration. */
  async function counts(ctx) { const d = await ctx.api('/noel/photos-admin'); const c = { validate: 0, create: 0 }; d.photos.forEach(p => { const k = phaseOf(p); if (c[k] !== undefined) c[k]++; }); return c; }
  async function admin(box, ctx) { box.innerHTML = '<div id="nc-st"></div><div id="nc-al"></div>'; await studio(box.querySelector('#nc-st'), ctx); await album(box.querySelector('#nc-al'), ctx); }
  window.NoelCards = { mount, photo, gift, admin, studio, album, counts, jpegFrom, makeZip, fileName };
})();
