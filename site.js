(() => {
  const FR = (document.documentElement.lang || '').startsWith('fr'), tx = (en, fr) => FR ? fr : en;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined';
  const animate = hasGsap && !reduce;

  /* header turns solid once you scroll */
  const top = $('.top');
  const onScroll = () => top.classList.toggle('solid', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile menu */
  const menuBtn = $('.menu-btn'), sheet = $('#sheet');
  const closeMenu = () => { sheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
  menuBtn.addEventListener('click', () => {
    if (!sheet.hidden) return closeMenu();
    sheet.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
  });
  $$('a', sheet).forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeMenu(); });

  /* hero: name rises letter by letter (the one intro moment) */
  $$('h1 .split').forEach(w => {
    const t = w.textContent; w.textContent = ''; w.setAttribute('aria-hidden', 'true');
    [...t].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; w.appendChild(s); });
  });
  if (animate) {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .1 });
    if ($('.pop')) tl.from('.pop', { scale: .7, autoAlpha: 0, duration: 1.1, ease: 'back.out(1.8)' });
    tl.from('h1 .ch', { yPercent: 115, duration: 1.2, stagger: .04 }, '-=.8');
  }

  /* avatar: tap on touch screens */
  $$('.pop').forEach(p => p.addEventListener('click', () => p.classList.toggle('on')));

  /* globe: Canada, then Québec, then Montréal */
  const gbox = $('#globe');
  if (gbox && typeof createGlobe !== 'undefined') try {
    const canvas = $('canvas', gbox);
    const MTL = [45.5017, -73.5673];
    const toPhi = lon => (-lon * Math.PI) / 180 - Math.PI / 2;
    const target = { phi: toPhi(MTL[1]), theta: (MTL[0] * Math.PI) / 180 * .55 };
    const st = { phi: target.phi + 2.6, theta: .15, scale: 1 };
    let w = 0;
    const size = () => { w = canvas.offsetWidth; };
    size(); addEventListener('resize', size);
    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(2, devicePixelRatio || 1), width: w * 2, height: w * 2,
      phi: st.phi, theta: st.theta, dark: 1, diffuse: 1.4, mapSamples: 20000, mapBrightness: 7,
      baseColor: [.32, .4, .44], markerColor: [222 / 255, 185 / 255, 146 / 255], glowColor: [.16, .24, .28],
      markers: [{ location: MTL, size: .06 }], scale: 1,
      onRender: s => { s.phi = st.phi; s.theta = st.theta; s.scale = st.scale; s.width = w * 2; s.height = w * 2; }
    });
    gbox.classList.add('ready');
    const land = () => { st.phi = target.phi; st.theta = target.theta; st.scale = 1.5; };
    if (animate) {
      gsap.timeline({ delay: .6 })
        .to(st, { phi: target.phi, theta: target.theta * .6, duration: 2.6, ease: 'power2.inOut' })   // Canada
        .to(st, { theta: target.theta, scale: 1.25, duration: 1.4, ease: 'power2.inOut' })              // Québec
        .to(st, { scale: 1.5, duration: 1.4, ease: 'power3.inOut' })                                   // Montréal
        .from('.globe-label', { autoAlpha: 0, y: 10, duration: .8 }, '-=.6');
    } else land();
    new IntersectionObserver(([e]) => { globe.toggle && globe.toggle(e.isIntersecting); }).observe(gbox);
  } catch (err) { /* no WebGL: skip the globe, keep the rest of the page working */ }

  /* flow maps */
  const MAPS = {
    a: {
      pairs: [['edi', 'sap'], ['inb', 'sap'], ['sap', 'sf'], ['sf', 'cm']],
      wide: { edi: [13, 24], inb: [13, 78], sap: [46, 50], sf: [78, 22], cm: [86, 78] },
      tall: { edi: [30, 8], inb: [70, 27], sap: [50, 47], sf: [30, 68], cm: [70, 90] },
      routes: [
        [['edi', tx('A partner distributor’s order arrives in the Web EDI portal.', 'La commande d’un distributeur partenaire arrive dans le portail Web EDI.')], ['sap', tx('I open it and create the matching order in SAP.', 'Je l’ouvre et je crée la commande correspondante dans SAP.')], ['edi', tx('Back in the portal, I mark it as completed.', 'De retour dans le portail, je la marque comme terminée.')]],
        [['sf', tx('A field or nurse case manager requests supplies for a patient in Salesforce.', 'Une gestionnaire de cas ou une infirmière demande des fournitures pour un patient dans Salesforce.')], ['sap', tx('I place the order in SAP.', 'Je passe la commande dans SAP.')], ['sf', tx('I post the order number back on the request.', 'J’inscris le numéro de commande sur la demande.')], ['cm', tx('The case manager updates the patient.', 'La gestionnaire de cas informe le patient.')]],
        [['inb', 'A pharmacy or hospital sends an order by email, fax or phone. Calls come through Genesys.'], ['sap', 'I enter the order in SAP.']]
      ]
    },
    b: {
      pairs: [['brief', 'draft'], ['draft', 'review'], ['review', 'launch']],
      wide: { brief: [13, 50], draft: [38, 24], review: [63, 76], launch: [87, 46] },
      tall: { brief: [32, 9], draft: [68, 31], review: [32, 58], launch: [68, 86] },
      routes: [
        [['brief', tx('We talk about your goal, your audience, the pages you need and what already exists.', 'On parle de votre objectif, de votre public, des pages nécessaires et de ce qui existe déjà.')], ['draft', tx('I build the structure and design, with the copy in English and French.', 'Je bâtis la structure et le design, avec les textes en français et en anglais.')], ['review', tx('You review it on a live preview and tell me what to change.', 'Vous le révisez sur un aperçu en ligne et vous me dites quoi changer.')], ['draft', tx('I make the changes.', 'J’apporte les changements.')], ['review', tx('You approve it.', 'Vous l’approuvez.')], ['launch', tx('I connect the domain and forms, then show you how to edit it yourself.', 'Je branche le domaine et les formulaires, puis je vous montre comment le modifier vous-même.')]],
        [['brief', tx('You tell me who the partner is and what you want from them.', 'Vous me dites qui est le partenaire et ce que vous attendez de lui.')], ['draft', tx('I write the deck in French and English, short enough that a busy sponsor reads all of it.', 'J’écris la présentation en français et en anglais, assez courte pour qu’un commanditaire occupé la lise en entier.')], ['review', tx('You and your team check the facts and the numbers.', 'Votre équipe et vous vérifiez les faits et les chiffres.')], ['launch', tx('You get a PDF ready to send, plus the editable file.', 'Vous recevez un PDF prêt à envoyer et le fichier modifiable.')]],
        [['brief', tx('You describe how the work gets done today and where it hurts.', 'Vous décrivez comment le travail se fait aujourd’hui et où ça coince.')], ['draft', tx('I map each step: who does it, and in which system.', 'Je dessine chaque étape : qui la fait, et dans quel système.')], ['review', tx('We walk through the map together so I can fix what I got wrong.', 'On parcourt la carte ensemble pour corriger ce que j’ai mal compris.')], ['launch', tx('You get a one-page map, a ranked list of fixes and a simple tracker.', 'Vous recevez une carte d’une page, une liste de correctifs classés et un suivi simple.')]]
      ]
    }
  };
  $$('[data-map]').forEach(root => {
    const cfg = MAPS[root.dataset.map];
    const map = $('.map', root), svg = $('.edges', map), token = $('.token', map), cap = $('.caption', root), chips = $$('.chip', root);
    const nodes = Object.fromEntries($$('.node', map).map(n => [n.dataset.id, n]));
    const pos = {}, edges = {};
    let cur = 0, tl = null, timer = null, visible = false;
    function layout() {
      const w = map.clientWidth, h = map.clientHeight, L = w < 620 ? cfg.tall : cfg.wide;
      Object.keys(nodes).forEach(k => {
        const nw = nodes[k].offsetWidth / 2 + 14, nh = nodes[k].offsetHeight / 2 + 14;
        pos[k] = { x: Math.min(w - nw, Math.max(nw, L[k][0] / 100 * w)), y: Math.min(h - nh, Math.max(nh, L[k][1] / 100 * h)) };
        nodes[k].style.left = pos[k].x + 'px'; nodes[k].style.top = pos[k].y + 'px';
      });
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = '';
      cfg.pairs.forEach(([a, b]) => {
        const A = pos[a], B = pos[b], dx = B.x - A.x, dy = B.y - A.y;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${A.x} ${A.y}Q${(A.x + B.x) / 2 - dy * .14} ${(A.y + B.y) / 2 + dx * .14} ${B.x} ${B.y}`);
        svg.appendChild(p); edges[a + '-' + b] = p;
      });
    }
    const edgeFor = (a, b) => edges[a + '-' + b] ? [edges[a + '-' + b], false] : [edges[b + '-' + a], true];
    const reset = () => { Object.values(nodes).forEach(n => n.classList.remove('hit')); Object.values(edges).forEach(p => p.classList.remove('live')); };
    function play(i) {
      cur = i;
      chips.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.setAttribute('aria-selected', k === i); });
      clearTimeout(timer); if (tl) tl.kill();
      layout(); reset();
      const steps = cfg.routes[i];
      if (!animate) {
        steps.forEach(([n], k) => { nodes[n].classList.add('hit'); if (k) edgeFor(steps[k - 1][0], n)[0].classList.add('live'); });
        cap.textContent = steps.map(s => s[1]).join(' '); return;
      }
      gsap.set(token, { x: pos[steps[0][0]].x, y: pos[steps[0][0]].y, autoAlpha: 0 });
      tl = gsap.timeline({ onComplete: () => { timer = setTimeout(() => play((cur + 1) % cfg.routes.length), 2600); } });
      tl.to(token, { autoAlpha: 1, duration: .3 }).add(() => { nodes[steps[0][0]].classList.add('hit'); cap.textContent = steps[0][1]; });
      for (let k = 1; k < steps.length; k++) {
        const [path, rev] = edgeFor(steps[k - 1][0], steps[k][0]), o = { t: 0 };
        tl.add(() => path.classList.add('live'), '+=1.1')
          .to(o, { t: 1, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { const pt = path.getPointAtLength((rev ? 1 - o.t : o.t) * path.getTotalLength()); gsap.set(token, { x: pt.x, y: pt.y }); } })
          .add(() => { nodes[steps[k][0]].classList.add('hit'); cap.textContent = steps[k][1]; });
      }
      if (!visible) tl.pause();
    }
    chips.forEach((c, k) => c.addEventListener('click', () => play(k)));
    let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => play(cur), 200); }).observe(map);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting; if (!tl) return;
      if (visible) { tl.resume(); if (tl.progress() === 1) timer = setTimeout(() => play((cur + 1) % cfg.routes.length), 1200); }
      else { tl.pause(); clearTimeout(timer); }
    }, { threshold: .25 }).observe(map);
    play(0);
  });

  /* videos: the file loads only when it gets close to the screen, plays only while visible, never with reduced motion */
  $$('video[data-src]').forEach(v => {
    const load = () => { if (!v.src) { v.src = v.dataset.src; v.load(); } };
    if (reduce) v.controls = true;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { load(); if (!reduce) v.play().catch(() => {}); } else if (v.src) v.pause();
    }, { rootMargin: '200px 0px', threshold: .01 }).observe(v);
  });

  /* scroll: smooth inertia (Lenis) and content that comes to the reader (GSAP ScrollTrigger) */
  let lenis = null;
  if (!reduce && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      lenis = new Lenis({ lerp: .09, wheelMultiplier: .95 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      /* in-page links glide instead of jumping, and land below the header */
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href'); if (id.length < 2) return;
        const t = document.querySelector(id); if (!t) return;
        e.preventDefault(); lenis.scrollTo(t, { offset: -72, duration: 1.4 });
        history.replaceState(null, '', id);
      }));
      window.__lenis = lenis;
    }
    /* headings rise word by word from behind a mask */
    $$('main .shead h2, main .case h3, main .shead-l, main h3.sub, main .svc h3, main .book h2').forEach(h => {
      if (h.children.length || h.dataset.split) return;
      h.dataset.split = '1';
      const words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = words.map(w => `<span class="wm" aria-hidden="true"><span class="wi">${w.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span></span>`).join(' ');
      gsap.from($$('.wi', h), { yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: .045, scrollTrigger: { trigger: h, start: 'top 90%', once: true } });
    });
    /* blocks glide up and settle as they arrive */
    const sel = 'main .shead p, main .case > div:not(.dash), main .job, main .svc > div, main .svc > svg, main .ns-facts > *, main .collection > *, main .gal > *, main .about > *, main .cols > div, main .book, main .contact .wrap > *, main .stats > div, main .dkpi, main .dfold, main .lede, main .kicker, main .routes, main .map';
    const items = $$(sel).filter(el => !el.closest('.hero'));
    gsap.set(items, { autoAlpha: 0, y: 70, scale: .97 });
    ScrollTrigger.batch(items, { start: 'top 92%', once: true, onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, scale: 1, duration: 1.15, ease: 'expo.out', stagger: .09, overwrite: true }) });
    /* photos open like a curtain, then drift slightly slower than the page */
    $$('main .winners .frame-media, main .strip-photos .frame-media, main .about .frame-media, main .ns-video, main .case .shot .frame-media').forEach(f => {
      const m = f.querySelector('img, video'); if (!m) return;
      gsap.fromTo(f, { clipPath: 'inset(18% 0 18% 0)' }, { clipPath: 'inset(0% 0 0% 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 90%', once: true } });
      gsap.fromTo(m, { scale: 1.18, yPercent: -5 }, { scale: 1.06, yPercent: 5, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    addEventListener('load', () => ScrollTrigger.refresh());
    document.addEventListener('dash:resize', () => ScrollTrigger.refresh());
  }

  /* screenshots behind the live replay */
  $$('[data-shots]').forEach(b => { const open = b.textContent, close = document.documentElement.lang.startsWith('fr') ? 'Masquer les captures' : 'Hide the screenshots';
    b.addEventListener('click', () => { const s = b.parentElement.parentElement.querySelector('.shots'); s.hidden = !s.hidden; b.textContent = s.hidden ? open : close; if (window.ScrollTrigger) ScrollTrigger.refresh(); }); });

  /* lightbox */
  const lb = $('#lb');
  if (lb) {
    const img = $('img', lb), cap = $('.lb-cap', lb);
    $$('.shot').forEach(s => s.addEventListener('click', () => { img.src = s.dataset.src; img.alt = s.dataset.cap; cap.textContent = s.dataset.cap; $('.lb-scroll', lb).scrollTop = 0; lb.showModal(); window.__lenis && window.__lenis.stop(); }));
    $('.lb-x', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('close', () => window.__lenis && window.__lenis.start());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  }

  /* booking form: validates, then opens the visitor's email app */
  const form = $('#book-form');
  if (form) {
    const done = $('#book-done');
    const setErr = (el, id, msg) => { const e = $('#' + id); e.textContent = msg; if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (el && msg) el.setAttribute('aria-describedby', id); return !msg; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = form.elements;
      const slots = $$('input[name="slot"]:checked', form).map(i => i.value);
      let ok = true;
      ok = setErr(f.name, 'e-name', f.name.value.trim() ? '' : tx('Please enter your name.', 'Veuillez entrer votre nom.')) && ok;
      ok = setErr(f.type, 'e-type', f.type.value ? '' : tx('Please choose what you need.', 'Veuillez choisir ce dont vous avez besoin.')) && ok;
      ok = setErr(f.msg, 'e-msg', f.msg.value.trim().length >= 20 ? '' : tx('Please write at least a sentence or two (20 characters).', 'Écrivez au moins une ou deux phrases (20 caractères).')) && ok;
      ok = setErr(null, 'e-slot', slots.length ? '' : tx('Please pick at least one time that works.', 'Choisissez au moins un moment qui vous convient.')) && ok;
      if (!ok) { const first = form.querySelector('[aria-invalid="true"]') || form.querySelector('input[name="slot"]'); first && first.focus(); return; }
      const body = [
        tx('Name: ', 'Nom : ') + f.name.value.trim(),
        f.org.value.trim() ? tx('Organization: ', 'Organisme : ') + f.org.value.trim() : '',
        tx('Need: ', 'Besoin : ') + f.type.value,
        tx('Usually free: ', 'Disponibilités : ') + slots.join(', '),
        tx('Language: ', 'Langue : ') + f.lang.value, '', f.msg.value.trim()
      ].filter((l, i) => l || i > 4).join('\n');
      location.href = 'mailto:aboubakar11@live.fr?subject=' + encodeURIComponent(tx('First conversation: ', 'Premier échange : ') + f.type.value) + '&body=' + encodeURIComponent(body);
      form.hidden = true; done.hidden = false; done.focus();
    });
  }
})();
