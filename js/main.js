(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- Cabecera y menú ---------- */
  const header = $('#header');
  const onScrollHeader = () => header.classList.toggle('is-solid', window.scrollY > 40);
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  const burger = $('#burger'), nav = $('#nav');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- Colección ---------- */
  const grid = $('#grid');
  const fmtAbv = v => v == null ? null : `${String(v).replace('.', ',')}% vol`;

  grid.innerHTML = PRODUCTS.map(p => `
    <article class="card" data-brand="${p.brand}" data-product="${p.id}" tabindex="0" role="button" aria-label="Ver ficha: ${BRANDS[p.brand]}, ${p.name}">
      <div class="card__img"><img src="img/productos/${p.id}.webp" alt="Botella ${BRANDS[p.brand]} ${p.name}" loading="lazy" width="640" height="866"><span class="card__glare"></span></div>
      <div class="card__body">
        <p class="card__brand">${BRANDS[p.brand]}${p.code ? ` · <b>${p.code}</b>` : ''}</p>
        <h3 class="card__name">${p.name}</h3>
        <p class="card__meta">${[p.type, '70 cl', fmtAbv(p.abv)].filter(Boolean).join(' · ')}</p>
      </div>
    </article>`).join('');

  const chips = $$('.chip');
  const applyFilter = f => {
    chips.forEach(c => {
      const on = c.dataset.filter === f;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on);
    });
    let i = 0;
    $$('.card', grid).forEach(card => {
      const show = f === 'all' || card.dataset.brand === f;
      card.hidden = !show;
      if (show && !reduce) { card.style.animation = 'none'; card.offsetWidth; card.style.animation = ''; card.style.setProperty('--i', i++); }
    });
  };
  chips.forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
  $$('.brandlist a').forEach(a => a.addEventListener('click', () => applyFilter(a.dataset.filter)));

  // Inclinación 3D de las tarjetas con brillo que sigue al cursor
  if (finePointer && !reduce) {
    grid.addEventListener('pointermove', e => {
      const card = e.target.closest('.card'); if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${(x - 0.5) * 12}deg`);
      card.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    });
    grid.addEventListener('pointerout', e => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
    });
  }

  /* ---------- Marcas: la imagen sigue al cursor ---------- */
  if (finePointer) {
    $$('.brand a').forEach(a => {
      const img = $('.brand__img', a);
      a.addEventListener('pointermove', e => {
        const r = a.getBoundingClientRect();
        img.style.setProperty('--x', `${e.clientX - r.left}px`);
        img.style.setProperty('--y', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Ficha de producto ---------- */
  const sheet = $('#sheet');
  const openSheet = id => {
    const p = PRODUCTS.find(x => x.id === id);
    if (!p) return;
    $('#sheet-img').src = `img/productos/${p.id}.webp`;
    $('#sheet-img').alt = `Botella ${BRANDS[p.brand]} ${p.name}`;
    $('#sheet-brand').textContent = BRANDS[p.brand] + (p.code ? ` · ${p.code}` : '');
    $('#sheet-title').textContent = p.name;
    $('#sheet-meta').textContent = [p.type, '70 cl', fmtAbv(p.abv), p.seal].filter(Boolean).join(' · ');
    const rows = [['Elaboración', p.elab], ['Cata', p.cata], ['Consumo', p.consumo]].filter(r => r[1]);
    $('#sheet-dl').innerHTML = rows.length > 1
      ? rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')
      : `<dt>Ficha técnica</dt><dd>Estamos preparando la ficha de este producto. Escríbenos y te la enviamos.</dd>`;
    sheet.showModal();
  };
  $$('[data-product]').forEach(el => {
    el.addEventListener('click', () => openSheet(el.dataset.product));
    if (el.tagName !== 'BUTTON') el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(el.dataset.product); }
    });
  });
  $('.sheet__close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  $('#sheet-cta').addEventListener('click', () => sheet.close());

  /* ---------- Formulario (sin servidor: abre el correo) ---------- */
  const form = $('#form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const status = $('.form__status', form);
    if (!form.checkValidity()) {
      status.textContent = 'Revisa los campos obligatorios y acepta la política de privacidad.';
      form.reportValidity();
      return;
    }
    const d = new FormData(form);
    const body = [
      `Perfil: ${d.get('perfil')}`,
      `Nombre: ${d.get('nombre')}`,
      d.get('empresa') ? `Empresa: ${d.get('empresa')}` : null,
      `Email: ${d.get('email')}`,
      d.get('telefono') ? `Teléfono: ${d.get('telefono')}` : null,
      '',
      d.get('mensaje')
    ].filter(x => x !== null).join('\n');
    location.href = `mailto:comunicacion@pazovaldomino.es?subject=${encodeURIComponent('Web · ' + d.get('perfil'))}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Se abrirá tu programa de correo con el mensaje preparado. Si no se abre, escríbenos a comunicacion@pazovaldomino.es o llama al +34 986 609 707.';
  });
  $$('[data-subject="distribuidor"]').forEach(a => a.addEventListener('click', () => {
    const r = $('input[name="perfil"][value="Distribuidor"]'); if (r) r.checked = true;
  }));

  /* ---------- Apariciones al hacer scroll ---------- */
  // Trayectoria: sin punto separador al principio de cada línea de nombres
  const names = $$('.trust__names li');
  if (names.length) {
    const mark = () => { let top = null; names.forEach(li => { li.classList.toggle('is-first', li.offsetTop !== top); top = li.offsetTop; }); };
    mark(); addEventListener('resize', mark); document.fonts?.ready.then(mark);
  }
  const items = $$('.reveal');
  const countUp = el => {
    const end = +el.dataset.count, start = end > 1000 ? end - 80 : 0, t0 = performance.now(), dur = 1400;
    const tick = t => {
      const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(start + (end - start) * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('is-in'));
  } else {
    const revealObs = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      const n = $('[data-count]', en.target); if (n) countUp(n);
      revealObs.unobserve(en.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => revealObs.observe(el));
  }

  // La línea de cobre del proceso se llena con el scroll
  const process = $('.process');
  const fillProcess = () => {
    const r = process.getBoundingClientRect();
    process.style.setProperty('--fill', smooth(innerHeight * 0.95, innerHeight * 0.35, r.top).toFixed(3));
  };

  /* =========================================================
     Animación de entrada
     La cortina se abre cuando la escena 3D está lista (mínimo 1,8 s, máximo 5 s).
     ========================================================= */
  const root = document.documentElement;
  const intro = $('#intro');
  const finishIntro = () => {
    window.__introDone = true;
    window.dispatchEvent(new Event('pv:intro-done'));
  };
  const showHero = () => requestAnimationFrame(() => root.classList.add('is-ready'));
  if (!intro || intro.hidden) { showHero(); finishIntro(); }
  else {
    const t0 = performance.now();
    requestAnimationFrame(() => intro.classList.add('is-on'));
    let done = false;
    const open = () => {
      if (done) return; done = true;
      intro.classList.add('is-loaded');
      setTimeout(() => {
        intro.classList.add('is-out');
        root.classList.remove('is-intro');
        setTimeout(() => { showHero(); finishIntro(); }, 380);
        setTimeout(() => { intro.hidden = true; }, 1500);
      }, 450);
    };
    const whenReady = () => setTimeout(open, Math.max(0, 1800 - (performance.now() - t0)));
    if (window.__pv3dReady) whenReady(); else window.addEventListener('pv:3d-ready', whenReady, { once: true });
    setTimeout(open, 5000);
    intro.addEventListener('click', open);   // quien tenga prisa puede saltarla
  }
  // Si el módulo 3D no llega a cargar (sin red, navegador antiguo), mostramos las fotos
  setTimeout(() => {
    if (!root.classList.contains('has-webgl')) root.classList.add('no-webgl');
  }, 7000);

  /* ---------- Bucle ligero: proceso y pasos sin WebGL ---------- */
  const stage = $('#scrolly'), stepEls = $$('.step');
  const frame = () => {
    if (process) fillProcess();
    if (root.classList.contains('no-webgl')) {
      const r = stage.getBoundingClientRect();
      const k = clamp(Math.floor(clamp(-r.top / (r.height - innerHeight), 0, 0.999) * 3), 0, 2);
      stepEls.forEach((el, i) => el.classList.toggle('is-active', i === k));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
