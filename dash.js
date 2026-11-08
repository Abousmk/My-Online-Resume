/* Interactive rebuilds of two Tableau projects. Data is pre-aggregated JSON in media/data. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const FR = (document.documentElement.lang || '').startsWith('fr'), tx = (en, fr) => FR ? fr : en, LOC = FR ? 'fr-CA' : 'en-CA';
  const TEAM_FR = {"Algeria":"Algérie","Argentina":"Argentine","Australia":"Australie","Austria":"Autriche","Belgium":"Belgique","Bolivia":"Bolivie","Bosnia & Herzegovina":"Bosnie-Herzégovine","Brazil":"Brésil","Bulgaria":"Bulgarie","Cameroon":"Cameroun","Cape Verde":"Cap-Vert","Chile":"Chili","China":"Chine","Colombia":"Colombie","Croatia":"Croatie","Czech Republic":"Tchéquie","Czechoslovakia":"Tchécoslovaquie","DR Congo":"RD Congo","Denmark":"Danemark","Dutch East Indies":"Indes néerlandaises","East Germany":"Allemagne de l'Est","Ecuador":"Équateur","Egypt":"Égypte","England":"Angleterre","Germany":"Allemagne","Greece":"Grèce","Haiti":"Haïti","Hungary":"Hongrie","Iceland":"Islande","Ireland":"Irlande","Israel":"Israël","Italy":"Italie","Jamaica":"Jamaïque","Japan":"Japon","Jordan":"Jordanie","Kuwait":"Koweït","Mexico":"Mexique","Morocco":"Maroc","Netherlands":"Pays-Bas","New Zealand":"Nouvelle-Zélande","North Korea":"Corée du Nord","Northern Ireland":"Irlande du Nord","Norway":"Norvège","Peru":"Pérou","Poland":"Pologne","Romania":"Roumanie","Russia":"Russie","Saudi Arabia":"Arabie saoudite","Scotland":"Écosse","Senegal":"Sénégal","Serbia":"Serbie","Serbia and Montenegro":"Serbie-et-Monténégro","Slovakia":"Slovaquie","Slovenia":"Slovénie","South Africa":"Afrique du Sud","South Korea":"Corée du Sud","Soviet Union":"Union soviétique","Spain":"Espagne","Sweden":"Suède","Switzerland":"Suisse","Trinidad and Tobago":"Trinité-et-Tobago","Tunisia":"Tunisie","Turkey":"Turquie","United Arab Emirates":"Émirats arabes unis","United States":"États-Unis","Uzbekistan":"Ouzbékistan","Wales":"Pays de Galles","West Germany":"Allemagne de l'Ouest","Yugoslavia":"Yougoslavie"};
  const tn = t => FR ? (TEAM_FR[t] || t) : t;
  const STAGE_FR = {"Group stage":"Phase de groupes","Round of 32":"Seizièmes de finale","Round of 16":"Huitièmes de finale","Quarter-finals":"Quarts de finale","Semi-finals":"Demi-finales","Final":"Finale","Champions":"Champions","Third-place match":"Match pour la 3e place"};
  const sg = s => FR ? (STAGE_FR[s] || s) : s;
  const TYPE_FR = {"Collision":"Collision","Dangerous goods released":"Fuite de marchandises dangereuses","Depressurization":"Dépressurisation","Difficult to control":"Difficile à contrôler","Part dragged on the ground":"Pièce traînée au sol","Declared emergency":"Urgence déclarée","Engine problem":"Problème de moteur","Fuel shortage":"Panne de carburant","Wrong or contaminated fuel":"Carburant inadéquat ou contaminé","Risk of collision or loss of separation":"Risque de collision ou perte d'espacement","Landing gear collapsed":"Train d'atterrissage affaissé","Loss of separation":"Perte d'espacement","Risk of collision":"Risque de collision","Runway excursion":"Sortie de piste","Slung load released":"Charge à l'élingue larguée","Smoke or fire":"Fumée ou feu","Transmission or gearbox":"Transmission ou boîte de vitesses","Crew unable to perform":"Équipage incapable d'agir"};
  const SPORT_FR = {"Basketball":"Basketball","Cross Country":"Cross-country","Curling":"Curling","Football":"Football","Hockey":"Hockey","Rugby":"Rugby","Soccer":"Soccer","Swimming":"Natation","Track and Field":"Athlétisme","Volleyball":"Volleyball","Wrestling":"Lutte"};
  const rl = r => FR ? ({ W: 'V', D: 'N', L: 'D' }[r]) : r;
  const sp = x => FR ? (SPORT_FR[x] || x) : x;
  const fmt = n => n == null || isNaN(n) ? '–' : Math.round(n).toLocaleString(LOC);
  const fmt1 = n => n == null || isNaN(n) ? '–' : (Math.round(n * 10) / 10).toLocaleString(LOC);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const title = s => FR ? (TYPE_FR[s] || s) : s;

  /* shared tooltip per dashboard */
  function tip(root) {
    const t = document.createElement('div'); t.className = 'dtip'; t.hidden = true; root.appendChild(t);
    return {
      show(html, x, y) {
        t.innerHTML = html; t.hidden = false;
        const r = root.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
        let left = x - r.left + 14, top = y - r.top - h - 12;
        if (left + w > r.width) left = x - r.left - w - 14;
        if (top < 0) top = y - r.top + 16;
        t.style.transform = `translate(${Math.max(0, left)}px,${top}px)`;
      },
      hide() { t.hidden = true; }
    };
  }

  /* line chart: x labels, series [{vals, cls, name}], highlight index */
  function line(box, { labels, series, mark, tipFn, tt, yFmt = fmt, xEvery, floor = 1 }) {
    box.innerHTML = '';
    const W = Math.max(280, box.clientWidth), H = Math.round(Math.min(300, Math.max(190, W * .42)));
    const P = { l: 44, r: 12, t: 12, b: 26 };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'dsvg', role: 'img' }, box);
    const max = Math.max(floor, ...series.flatMap(s => s.vals)) * 1.08, n = labels.length;
    const short = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '') + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'k' : v >= 1e3 ? (v / 1e3).toFixed(1).replace('.0', '') + 'k' : yFmt(v);
    const X = i => P.l + (n === 1 ? 0 : i * (W - P.l - P.r) / (n - 1)), Y = v => H - P.b - v / max * (H - P.t - P.b);
    for (let g = 0; g <= 3; g++) {
      const v = max / 1.08 * g / 3, y = Y(v);
      el('line', { x1: P.l, x2: W - P.r, y1: y, y2: y, class: 'grid' }, svg);
      el('text', { x: P.l - 8, y: y + 4, class: 'ax', 'text-anchor': 'end' }, svg).textContent = short(v);
    }
    const lw = Math.max(...labels.map(l => String(l).length)) * 6.5 + 14, every = xEvery || Math.ceil(n / Math.max(2, Math.floor((W - P.l - P.r) / lw)));
    labels.forEach((l, i) => { if ((i % every === 0 && (n - 1 - i >= every * .6 || i === 0)) || i === n - 1) { const tx = el('text', { x: X(i), y: H - 6, class: 'ax', 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, svg); tx.textContent = l; } });
    series.forEach(s => {
      if (s.area) el('path', { d: `M${X(0)},${Y(0)} ` + s.vals.map((v, i) => `L${X(i)},${Y(v)}`).join(' ') + ` L${X(n - 1)},${Y(0)} Z`, class: 'area ' + (s.cls || '') }, svg);
      el('path', { d: s.vals.map((v, i) => (i ? 'L' : 'M') + X(i) + ',' + Y(v)).join(' '), class: 'ln ' + (s.cls || '') }, svg);
    });
    if (mark != null) { el('line', { x1: X(mark), x2: X(mark), y1: P.t, y2: H - P.b, class: 'markl' }, svg); series.forEach(s => el('circle', { cx: X(mark), cy: Y(s.vals[mark]), r: 4, class: 'dot ' + (s.cls || '') }, svg)); }
    const guide = el('line', { y1: P.t, y2: H - P.b, class: 'guide', visibility: 'hidden' }, svg);
    const hit = el('rect', { x: P.l, y: 0, width: W - P.l - P.r, height: H, fill: 'transparent' }, svg);
    const move = e => {
      const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
      const i = Math.max(0, Math.min(n - 1, Math.round((px - P.l) / ((W - P.l - P.r) / Math.max(1, n - 1)))));
      guide.setAttribute('x1', X(i)); guide.setAttribute('x2', X(i)); guide.setAttribute('visibility', 'visible');
      tt.show(tipFn(i), e.clientX, e.clientY);
    };
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { guide.setAttribute('visibility', 'hidden'); tt.hide(); });
  }

  /* horizontal bars in HTML */
  function bars(box, items, { valFmt = fmt, active, onPick, tt, tipFn } = {}) {
    const max = Math.max(1, ...items.map(d => d.v));
    box.innerHTML = items.map((d, i) => `<button type="button" class="bar${active === d.k ? ' on' : ''}" data-i="${i}" ${onPick ? '' : 'tabindex="-1"'}>
      <span class="bl">${esc(d.label)}${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</span><span class="bt"><i style="width:${(d.v / max * 100).toFixed(1)}%"></i></span><span class="bv">${valFmt(d.v)}</span></button>`).join('') || `<p class="muted">${tx('No data for this range.', 'Aucune donnée pour cette période.')}</p>`;
    $$('.bar', box).forEach(b => {
      const d = items[+b.dataset.i];
      if (onPick) b.addEventListener('click', () => onPick(d));
      if (tipFn) { b.addEventListener('pointermove', e => tt.show(tipFn(d), e.clientX, e.clientY)); b.addEventListener('pointerleave', () => tt.hide()); }
    });
  }

  const watch = (node, fn) => { let w = node.clientWidth; new ResizeObserver(() => { if (Math.abs(node.clientWidth - w) > 8) { w = node.clientWidth; fn(); } }).observe(node); };

  /* ---------------- Aircraft ---------------- */
  function aircraft(root, D) {
    const tt = tip(root), Y = D.years, iOf = y => Y.indexOf(y);
    const S = { from: 1976, to: Y[Y.length - 1], metric: 'n', model: 'n', type: null };
    const fromSel = $('[data-a="from"]', root), toSel = $('[data-a="to"]', root);
    fromSel.innerHTML = toSel.innerHTML = Y.map(y => `<option>${y}</option>`).join('');
    fromSel.value = S.from; toSel.value = S.to;
    const sl = a => a.slice(iOf(S.from), iOf(S.to) + 1);
    const render = () => {
      const yrs = Y.slice(iOf(S.from), iOf(S.to) + 1);
      const occ = sum(sl(D.total)), fat = sum(sl(D.totalFat));
      const peak = yrs[sl(D.total).indexOf(Math.max(...sl(D.total)))];
      $('[data-k="occ"]', root).textContent = fmt(occ);
      $('[data-k="fat"]', root).textContent = fmt(fat);
      $('[data-k="peak"]', root).textContent = peak;
      $('[data-k="rng"]', root).textContent = `${S.from} ${tx('to', 'à')} ${S.to}`;

      const types = Object.entries(D.types).map(([k, t]) => ({ k, label: title(k), v: sum(sl(S.metric === 'n' ? t.n : t.f)) })).filter(d => d.v > 0).sort((a, b) => b.v - a.v).slice(0, 6);
      bars($('[data-c="types"]', root), types, {
        active: S.type, tt, valFmt: fmt,
        tipFn: d => `<b>${esc(d.label)}</b><br>${fmt(d.v)} ${S.metric === 'n' ? tx('occurrences', 'événements') : tx('deaths', 'décès')}<br><span>${tx('Click to plot it by year', 'Cliquez pour la tracer par année')}</span>`,
        onPick: d => { S.type = S.type === d.k ? null : d.k; render(); }
      });
      $('[data-a="clear"]', root).hidden = !S.type;
      const ser = [{ vals: sl(D.total), cls: 'a1', area: true, name: tx('All occurrences', 'Tous les événements') }];
      if (S.type) ser.push({ vals: sl(D.types[S.type].n), cls: 'a2', name: title(S.type) });
      $('[data-k="lineleg"]', root).innerHTML = ser.map(s => `<span class="lg ${s.cls}">${esc(s.name)}</span>`).join('');
      line($('[data-c="year"]', root), {
        labels: yrs, series: ser, tt,
        tipFn: i => `<b>${yrs[i]}</b><br>${ser.map(s => `${esc(s.name)}: ${fmt(s.vals[i])}`).join('<br>')}<br>${tx('Deaths that year', 'Décès cette année-là')} : ${fmt(sl(D.totalFat)[i])}`
      });

      const minN = 30;
      const models = Object.entries(D.models).map(([k, m]) => {
        const n = sum(sl(m.n)), f = sum(sl(m.f));
        return { k, label: k, make: m.make, n, f, v: S.model === 'n' ? n : (n >= minN ? f / n : 0) };
      }).filter(d => d.v > 0).sort((a, b) => b.v - a.v).slice(0, 10);
      $('[data-k="modnote"]', root).textContent = S.model === 'n' ? tx('Aircraft involved in an occurrence, per model.', 'Aéronefs impliqués dans un événement, par modèle.') : tx(`Average deaths per aircraft involved. Only models with at least ${minN} records in the range, so one crash cannot top the list.`, `Décès moyens par aéronef impliqué. Seulement les modèles avec au moins ${minN} fiches sur la période, pour qu'un seul écrasement ne puisse pas mener le classement.`);
      bars($('[data-c="models"]', root), models, {
        tt, valFmt: S.model === 'n' ? fmt : v => v.toFixed(2),
        tipFn: d => `<b>${esc(d.label)}</b> · ${esc(d.make)}<br>${fmt(d.n)} ${tx('aircraft records', 'fiches d’aéronefs')}<br>${fmt(d.f)} ${tx('deaths', 'décès')}`
      });

      const by = Math.max(S.from, 1987), bi = iOf(by), ei = iOf(S.to);
      const B = D.makes.BOEING.slice(bi, ei + 1), A = D.makes.AIRBUS.slice(bi, ei + 1), byrs = Y.slice(bi, ei + 1);
      $('[data-k="ba"]', root).innerHTML = `<span class="lg a1">Boeing ${fmt(sum(B))}</span><span class="lg a2">Airbus ${fmt(sum(A))}</span>`;
      const bx = $('[data-c="ba"]', root);
      if (byrs.length < 2) { bx.innerHTML = `<p class="muted">${tx('Pick a range that ends after 1987.', 'Choisissez une période qui finit après 1987.')}</p>`; return; }
      line(bx, { labels: byrs, series: [{ vals: B, cls: 'a1', name: 'Boeing' }, { vals: A, cls: 'a2', name: 'Airbus' }], tt, tipFn: i => `<b>${byrs[i]}</b><br>Boeing: ${fmt(B[i])}<br>Airbus: ${fmt(A[i])}` });
    };
    fromSel.addEventListener('change', () => { S.from = +fromSel.value; if (S.from > S.to) { S.to = S.from; toSel.value = S.to; } render(); });
    toSel.addEventListener('change', () => { S.to = +toSel.value; if (S.to < S.from) { S.from = S.to; fromSel.value = S.from; } render(); });
    $$('[data-a="metric"] button', root).forEach(b => b.addEventListener('click', () => { S.metric = b.dataset.v; seg(b); render(); }));
    $$('[data-a="model"] button', root).forEach(b => b.addEventListener('click', () => { S.model = b.dataset.v; seg(b); render(); }));
    $('[data-a="clear"]', root).addEventListener('click', () => { S.type = null; render(); });
    $$('[data-a="preset"] button', root).forEach(b => b.addEventListener('click', () => { const [f, t] = b.dataset.v.split('-').map(Number); S.from = f; S.to = t; fromSel.value = f; toSel.value = t; render(); }));
    render(); watch(root, render);
  }
  const seg = b => { $$('button', b.parentElement).forEach(x => x.setAttribute('aria-pressed', x === b)); };

  /* ---------------- Africa at the World Cup (openfootball, CC0) ---------------- */
  function worldcup(root, D) {
    const tt = tip(root), AF = new Set(D.africa), E = D.editions, M = D.matches, L = D.stages;
    const L2 = {}; Object.keys(L).forEach(k => { L2[k] = sg(L[k]); });
    const MILE = FR ? { 1934: 'L’Égypte, première équipe africaine', 1978: 'La Tunisie gagne le premier match africain', 1990: 'Le Cameroun, premier quart de finale', 2010: 'Première Coupe du monde en Afrique', 2022: 'Le Maroc, première demi-finale', 2026: 'Dix équipes africaines' } : { 1934: 'Egypt, the first African team', 1978: 'Tunisia wins the first African match', 1990: 'Cameroon, first quarter-final', 2010: 'First World Cup in Africa', 2022: 'Morocco, first semi-final', 2026: 'Ten African teams' };
    const allTeams = [...new Set(M.flatMap(m => [m[1], m[2]]))].sort((a, b) => a.localeCompare(b));
    const S = { y: 2026, team: "Côte d'Ivoire" };
    const res = (m, t) => { const me = m[1] === t ? 0 : 1, gs = me ? m[4] : m[3], gc = me ? m[3] : m[4]; return { r: gs > gc ? 'W' : gs < gc ? 'L' : 'D', gs, gc, opp: me ? m[1] : m[2], pen: m[5] ? (me ? [m[5][1], m[5][0]] : m[5]) : null }; };
    const afIn = e => Object.entries(e.best).filter(([t]) => AF.has(t)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const vsWorld = y => { let W = 0, Dr = 0, Lo = 0; M.filter(m => m[0] === y).forEach(m => { const a = AF.has(m[1]), b = AF.has(m[2]); if (a === b) return; const r = res(m, a ? m[1] : m[2]).r; W += r === 'W'; Dr += r === 'D'; Lo += r === 'L'; }); return [W, Dr, Lo]; };
    /* KPIs */
    const apps = E.reduce((t, e) => t + afIn(e).length, 0), afm = M.filter(m => AF.has(m[1]) || AF.has(m[2]));
    let wins = 0; afm.forEach(m => { [m[1], m[2]].forEach(t => { if (AF.has(t) && res(m, t).r === 'W') wins++; }); });
    $('[data-k="apps"]', root).textContent = apps; $('[data-k="afm"]', root).textContent = afm.length; $('[data-k="wins"]', root).textContent = wins;
    const tSel = $('[data-f="team"]', root);
    tSel.innerHTML = `<optgroup label="${tx('African teams', 'Équipes africaines')}">${D.africa.map(t => `<option value="${esc(t)}">${esc(tn(t))}</option>`).join('')}</optgroup><optgroup label="${tx('All teams', 'Toutes les équipes')}">${allTeams.filter(t => !AF.has(t)).map(t => `<option value="${esc(t)}">${esc(tn(t))}</option>`).join('')}</optgroup>`;

    const road = box => {
      box.innerHTML = '';
      const W = Math.max(300, box.clientWidth), narrow = W < 640, n = E.length;
      const cell = Math.max(9, Math.min(22, (W - 20) / n - 4)), gap = (W - n * cell) / (n + 1);
      const top = narrow ? 18 : 88, H = top + 10 * (cell + 3) + 34;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'dsvg', role: 'img', 'aria-label': tx('African teams at each World Cup and how far they went', 'Équipes africaines à chaque Coupe du monde et tour atteint') }, box);
      const base = H - 30, notes = [];
      E.forEach((e, k) => {
        const x = gap + k * (cell + gap), list = afIn(e);
        const col = el('g', { class: 'roadcol' + (e.y === S.y ? ' on' : ''), tabindex: 0, role: 'button', 'aria-label': `${e.y} : ${list.length} ${tx('African teams', 'équipes africaines')}` }, svg);
        el('rect', { x: x - gap / 2, y: top - 6, width: cell + gap, height: base - top + 30, class: 'colhit' }, col);
        if (!list.length) el('rect', { x, y: base - 2, width: cell, height: 2, class: 'none' }, col);
        list.slice().reverse().forEach(([t, s], j) => {
          const r = el('rect', { x, y: base - (j + 1) * (cell + 3), width: cell, height: cell, rx: 2, class: 'sq s' + Math.min(s, 6) }, col);
          const html = `<b>${esc(tn(t))}, ${e.y}</b><br>${L2[s]}`;
          r.addEventListener('pointermove', ev => tt.show(html, ev.clientX, ev.clientY)); r.addEventListener('pointerleave', () => tt.hide());
        });
        const lab = el('text', { x: x + cell / 2, y: H - 12, class: 'ax', 'text-anchor': 'middle' }, col);
        lab.textContent = narrow ? ([1930, 1970, 1998, 2026].includes(e.y) ? e.y : '') : "'" + String(e.y).slice(2);
        col.addEventListener('click', () => { S.y = e.y; render(); });
        col.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); S.y = e.y; render(); } });
        if (MILE[e.y]) {
          const yTop = base - Math.max(1, list.length) * (cell + 3) - 6;
          if (narrow) { notes.push(`${e.y}: ${MILE[e.y]}`); el('text', { x: x + cell / 2, y: yTop - 2, class: 'mnum', 'text-anchor': 'middle' }, svg).textContent = notes.length; }
          else {
            const ly = top - 82 + (Object.keys(MILE).indexOf(String(e.y)) % 3) * 22;
            el('line', { x1: x + cell / 2, x2: x + cell / 2, y1: ly + 14, y2: yTop, class: 'mline' }, svg);
            const anchorEnd = x > W - 140, t = el('text', { x: x + cell / 2 + (anchorEnd ? 4 : -4), y: ly + 10, class: 'mtxt', 'text-anchor': anchorEnd ? 'end' : 'start' }, svg);
            t.textContent = `${e.y} · ${MILE[e.y]}`;
          }
        }
      });
      if (notes.length) { const ol = document.createElement('ol'); ol.className = 'annos'; ol.innerHTML = notes.map(t => `<li>${esc(t)}</li>`).join(''); box.appendChild(ol); }
    };

    const wdl = box => {
      box.innerHTML = '';
      const ys = E.filter(e => { const [a, b, c] = vsWorld(e.y); return a + b + c > 0; });
      const W = Math.max(280, box.clientWidth), H = 200, P = { l: 34, r: 8, t: 8, b: 24 }, n = ys.length;
      const bw = (W - P.l - P.r) / n * .72, X = k => P.l + k * (W - P.l - P.r) / n + ((W - P.l - P.r) / n - bw) / 2, Y = v => P.t + (1 - v) * (H - P.t - P.b);
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'dsvg', role: 'img', 'aria-label': tx('Results of African teams against the rest of the world', 'Résultats des équipes africaines contre le reste du monde') }, box);
      [0, .5, 1].forEach(v => { el('line', { x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); el('text', { x: P.l - 6, y: Y(v) + 4, class: 'ax', 'text-anchor': 'end' }, svg).textContent = v * 100 + '%'; });
      ys.forEach((e, k) => {
        const [w, d, l] = vsWorld(e.y), t = w + d + l; let acc = 0;
        [[w, 'w'], [d, 'd'], [l, 'l']].forEach(([v, c]) => { const h = v / t; el('rect', { x: X(k), y: Y(acc + h), width: bw, height: Math.max(0, Y(acc) - Y(acc + h)), class: 'wdl ' + c }, svg); acc += h; });
        const hit = el('rect', { x: X(k) - 2, y: P.t, width: bw + 4, height: H - P.t - P.b, fill: 'transparent' }, svg);
        const html = tx(`<b>${e.y}</b>, against non-African teams<br>${w} won, ${d} drawn, ${l} lost`, `<b>${e.y}</b>, contre des équipes non africaines<br>${w} gagnés, ${d} nuls, ${l} perdus`);
        hit.addEventListener('pointermove', ev => tt.show(html, ev.clientX, ev.clientY)); hit.addEventListener('pointerleave', () => tt.hide());
        if (k === 0 || k === n - 1 || k % Math.ceil(n / 6) === 0) el('text', { x: X(k) + bw / 2, y: H - 6, class: 'ax', 'text-anchor': 'middle' }, svg).textContent = e.y;
      });
      const early = ys.filter(e => e.y < 2000).map(e => vsWorld(e.y)), late = ys.filter(e => e.y >= 2000).map(e => vsWorld(e.y));
      const share = a => { const s = a.reduce((x, y) => [x[0] + y[0], x[1] + y[1], x[2] + y[2]], [0, 0, 0]); return s[0] / (s[0] + s[1] + s[2]); };
      $('[data-k="wdlnote"]', root).textContent = tx(`The win rate moved less than you might think: ${Math.round(share(early) * 100)}% of matches against non-African teams before 2000, ${Math.round(share(late) * 100)}% since. What changed is the number of teams and the deep runs.`, `Le taux de victoire a moins bougé qu’on le pense : ${Math.round(share(early) * 100)} % des matchs contre des équipes non africaines avant 2000, ${Math.round(share(late) * 100)} % depuis. Ce qui a changé, c’est le nombre d’équipes et les longs parcours.`);
    };

    const edition = () => {
      const e = E.find(x => x.y === S.y), list = afIn(e);
      $('[data-k="edt"]', root).textContent = FR ? `${S.y} : ${list.length ? list.length + ' équipe' + (list.length > 1 ? 's' : '') + ' africaine' + (list.length > 1 ? 's' : '') : 'aucune équipe africaine'}` : `${S.y}: ${list.length ? list.length + ' African team' + (list.length > 1 ? 's' : '') : 'no African team'}`;
      $('[data-c="ed"]', root).innerHTML = list.map(([t, s]) => {
        const ms = M.filter(m => m[0] === S.y && (m[1] === t || m[2] === t)).map(m => { const r = res(m, t); return `<span class="rs ${r.r}" title="${esc(sg(m[6]))}">${rl(r.r)} ${r.gs}-${r.gc}${r.pen ? ' p' : ''} <em>${esc(tn(r.opp))}</em></span>`; }).join('');
        return `<div class="edrow"><button type="button" class="edteam" data-t="${esc(t)}">${esc(tn(t))}<span class="st s${Math.min(s, 6)}">${L2[s]}</span></button><div class="rss">${ms}</div></div>`;
      }).join('') || `<p class="muted">${tx('No African team qualified in', 'Aucune équipe africaine qualifiée en')} ${S.y}.</p>`;
      $$('.edteam', root).forEach(b => b.addEventListener('click', () => { S.team = b.dataset.t; tSel.value = S.team; render(); }));
    };

    const team = () => {
      const t = S.team, ms = M.filter(m => m[1] === t || m[2] === t);
      let w = 0, d = 0, l = 0, gf = 0, ga = 0; ms.forEach(m => { const r = res(m, t); w += r.r === 'W'; d += r.r === 'D'; l += r.r === 'L'; gf += r.gs; ga += r.gc; });
      const eds = E.filter(e => e.best[t]), best = eds.reduce((a, e) => Math.max(a, e.best[t]), 0);
      $('[data-k="tsum"]', root).textContent = FR ? `${eds.length} Coupe${eds.length === 1 ? '' : 's'} du monde, ${ms.length} matchs : ${w} gagnés, ${d} nuls, ${l} perdus, ${gf} buts marqués, ${ga} encaissés. Meilleur résultat : ${L2[best] || '–'}.` : `${eds.length} World Cup${eds.length === 1 ? '' : 's'}, ${ms.length} matches: ${w} won, ${d} drawn, ${l} lost, ${gf} goals scored, ${ga} conceded. Best: ${L[best] || '–'}.`;
      $('[data-c="strip"]', root).innerHTML = E.map(e => { const s = e.best[t]; return `<span class="pip${s ? ' s' + Math.min(s, 6) : ''}" title="${e.y}${s ? ' : ' + L2[s] : tx(': did not take part', ' : absente')}"><i></i><b>${String(e.y).slice(2)}</b></span>`; }).join('');
      $('[data-c="tmatches"]', root).innerHTML = ms.slice().reverse().map(m => { const r = res(m, t); return `<li><span class="yr">${m[0]}</span><span class="rs ${r.r}">${rl(r.r)} ${r.gs}-${r.gc}${r.pen ? ` (${r.pen[0]}-${r.pen[1]} ${tx('pens', 'tab')})` : ''}</span><span>${tx('vs', 'contre')} ${esc(tn(r.opp))}</span><span class="muted">${esc(sg(m[6]))}</span></li>`; }).join('');
    };
    const render = () => { road($('[data-c="road"]', root)); wdl($('[data-c="wdl"]', root)); edition(); team(); };
    tSel.value = S.team; tSel.addEventListener('change', () => { S.team = tSel.value; render(); });
    render(); watch(root, render);
  }

  /* ---------------- U SPORTS coaches (data compiled during the internship) ---------------- */
  function usports(root, D) {
    const tt = tip(root), G = FR ? { M: 'masculin', W: 'féminin', X: 'mixte' } : { M: 'Men', W: 'Women', X: 'Mixed' };
    const R = D.r.map(r => ({ u: D.u[r[0]], s: D.s[r[1]], g: r[2], a: r[3], b: r[4], n: r[5], cur: !!r[6], len: r[3] != null ? Math.max(1, r[4] - r[3]) : null }));
    const S = { sport: '', uni: '', g: '' };
    const sSel = $('[data-f="sport"]', root), uSel = $('[data-f="uni"]', root), gSel = $('[data-f="g"]', root);
    sSel.innerHTML = `<option value="">${tx('All sports', 'Tous les sports')}</option>` + D.s.map(x => `<option value="${esc(x)}">${esc(sp(x))}</option>`).join('');
    uSel.innerHTML = `<option value="">${tx('All universities', 'Toutes les universités')}</option>` + D.u.map(x => `<option>${esc(x)}</option>`).join('');
    gSel.innerHTML = FR ? '<option value="">Tous les programmes</option><option value="M">Masculin</option><option value="W">Féminin</option><option value="X">Mixte</option>' : '<option value="">All programs</option><option value="M">Men</option><option value="W">Women</option><option value="X">Mixed</option>';
    const BK = FR ? [['1 saison', 1, 1], ['2 à 3', 2, 3], ['4 à 6', 4, 6], ['7 à 10', 7, 10], ['11 à 20', 11, 20], ['Plus de 20', 21, 99]] : [['1 season', 1, 1], ['2 to 3', 2, 3], ['4 to 6', 4, 6], ['7 to 10', 7, 10], ['11 to 20', 11, 20], ['More than 20', 21, 99]];
    const render = () => {
      const f = R.filter(r => (!S.sport || r.s === S.sport) && (!S.uni || r.u === S.uni) && (!S.g || r.g === S.g)), dated = f.filter(r => r.len != null);
      const lens = dated.map(r => r.len).sort((a, b) => a - b), med = lens.length ? lens[Math.floor(lens.length / 2)] : null;
      $('[data-k="u-n"]', root).textContent = fmt(f.length);
      $('[data-k="u-c"]', root).textContent = fmt(new Set(f.filter(r => r.n).map(r => r.n + '|' + r.u)).size);
      $('[data-k="u-med"]', root).textContent = med == null ? '–' : med + (med === 1 ? tx(' season', ' saison') : tx(' seasons', ' saisons'));
      $('[data-k="u-cur"]', root).textContent = fmt(f.filter(r => r.cur).length);
      bars($('[data-c="u-len"]', root), BK.map(([l, a, b]) => ({ k: l, label: l, v: dated.filter(r => r.len >= a && r.len <= b).length })), { tt, valFmt: fmt, tipFn: d => `<b>${esc(d.label)}${d === undefined || d.label.startsWith('1 ') ? '' : tx(' seasons', ' saisons')}</b><br>${fmt(d.v)} ${tx('coaching tenures', 'mandats')} (${dated.length ? Math.round(d.v / dated.length * 100) : 0} %)` });
      const top = dated.filter(r => r.n).sort((a, b) => b.len - a.len).slice(0, 8);
      bars($('[data-c="u-top"]', root), top.map(r => ({ k: r.n + r.u, label: r.n, sub: FR ? `${r.u.replace('University of ', 'U. of ').replace(' University', '')}, ${sp(r.s).toLowerCase()} ${G[r.g]}` : `${r.u.replace('University of ', 'U. of ').replace(' University', '')}, ${G[r.g]}'s ${r.s.toLowerCase()}`, v: r.len, r })), { tt, valFmt: v => v + tx(' yrs', ' ans'), tipFn: d => FR ? `<b>${esc(d.r.n)}</b><br>${esc(d.r.u)}<br>${esc(sp(d.r.s).toLowerCase())} ${G[d.r.g]}, de ${d.r.a} à ${d.r.cur ? 'aujourd’hui' : d.r.b}` : `<b>${esc(d.r.n)}</b><br>${esc(d.r.u)}<br>${G[d.r.g]}'s ${esc(d.r.s.toLowerCase())}, ${d.r.a} to ${d.r.cur ? 'today' : d.r.b}` });
      const bySport = D.s.map(s => ({ k: s, label: sp(s), v: f.filter(r => r.s === s).length })).filter(d => d.v).sort((a, b) => b.v - a.v);
      bars($('[data-c="u-sport"]', root), bySport, { tt, valFmt: fmt, active: S.sport, onPick: d => { S.sport = S.sport === d.k ? '' : d.k; sSel.value = S.sport; render(); }, tipFn: d => `<b>${esc(d.label)}</b><br>${fmt(d.v)} ${tx('records', 'fiches')}<br><span>${tx('Select to filter', 'Cliquez pour filtrer')}</span>` });
      const share = dated.length ? Math.round(dated.filter(r => r.len <= 3).length / dated.length * 100) : 0;
      $('[data-k="u-note"]', root).textContent = dated.length ? tx(`${share}% of these tenures lasted three seasons or less.`, `${share} % de ces mandats ont duré trois saisons ou moins.`) : tx('No dated records for this selection.', 'Aucune fiche datée pour cette sélection.');
    };
    [[sSel, 'sport'], [uSel, 'uni'], [gSel, 'g']].forEach(([el2, k]) => el2.addEventListener('change', () => { S[k] = el2.value; render(); }));
    render(); watch(root, render);
  }

  /* load each dashboard when it gets close to the screen */
  const boot = { aircraft, worldcup, usports };
  const start = root => fetch(root.dataset.src).then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(d => { root.classList.add('ready'); boot[root.dataset.dash](root, d); })
    .catch(() => { root.classList.add('failed'); const m = $('.dload', root); if (m) m.textContent = tx('The data could not load. Refresh the page to try again.', 'Les données n’ont pas pu se charger. Rechargez la page pour réessayer.'); });
  const roots = $$('[data-dash]');
  /* each dashboard opens as a teaser; the reader chooses to see the rest */
  roots.forEach((root, k) => {
    root.classList.add('folded'); root.id = root.id || 'dash-' + root.dataset.dash;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost dfold'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', root.id);
    b.textContent = tx('Open the full dashboard', 'Ouvrir le tableau de bord complet');
    b.addEventListener('click', () => {
      const open = root.classList.toggle('folded') === false;
      b.setAttribute('aria-expanded', open); b.textContent = open ? tx('Show less', 'Réduire') : tx('Open the full dashboard', 'Ouvrir le tableau de bord complet');
      document.dispatchEvent(new Event('dash:resize'));
      if (!open) { if (window.__lenis) window.__lenis.scrollTo(root, { offset: -90 }); else root.scrollIntoView({ block: 'start' }); }
    });
    root.after(b);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } }), { rootMargin: '400px 0px' });
    roots.forEach(r => io.observe(r));
  } else roots.forEach(start);
})();
