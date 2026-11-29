 /* Sweet Luxury · main.js (versão 2)
   Sem dependências.
   - Hero com 4 slides: a imagem fica à direita e o JS posiciona-a no extremo direito.
   - Os produtos usam blocos de cor com o nome em destaque (sem fotografias).
   Para trocar produtos ou preços, edite a lista PRODUTOS. */
(() => {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------- Utilitários ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches && !reduceMotion;
  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => `${new Intl.NumberFormat('pt-PT').format(n)} Kz`;

  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const fmtDate = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  /* ---------- Produtos [valores de exemplo: confirmar preços e textos] ---------- */
  const PRODUTOS = [
    { id: 'trufa-castanha', nome: 'Trufa de chocolate', rotulo: 'Castanha', categoria: 'trufas', cor: 'chocolate', preco: 1500, descricao: 'Ganache de chocolate coberta de granulado castanho, feita à mão.' },
    { id: 'trufa-rosa', nome: 'Trufa rosa', rotulo: 'Rosa', categoria: 'trufas', cor: 'rosa', preco: 1500, descricao: 'Ganache de chocolate com granulado rosa, para oferecer ou celebrar.' },
    { id: 'trufa-branca', nome: 'Trufa branca', rotulo: 'Branca', categoria: 'trufas', cor: 'creme', preco: 1600, descricao: 'Versão de chocolate branco com granulado cremoso.' },
    { id: 'caixa-9', nome: 'Caixa de 9 trufas', rotulo: 'Caixa', categoria: 'trufas', cor: 'vinho', preco: 13500, descricao: 'Mistura de sabores numa caixa para oferecer, com laço.' },
    { id: 'cupcake', nome: 'Cupcake de chocolate', rotulo: 'Cupcake', categoria: 'cupcakes', cor: 'pessego', preco: 2500, descricao: 'Bolo de chocolate com cobertura cremosa e um morango por cima.' },
    { id: 'chocolate-fondue', nome: 'Chocolate para fondue', rotulo: 'Fondue', categoria: 'chocolate', cor: 'vinho', preco: 3500, descricao: 'Chocolate derretido e cremoso, pronto para mergulhar.' }
  ];

  const findProduct = (id) => PRODUTOS.find((p) => p.id === id);

  /* ---------- Aviso (toast) ---------- */
  const toastEl = $('[data-toast]');
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  /* ---------- Revelação ao deslizar ---------- */
  const revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, io) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    : null;

  function reveal(nodes) {
    nodes.forEach((n) => {
      if (revealIO) revealIO.observe(n);
      else n.classList.add('is-visible');
    });
  }

  /* ---------- Cabeçalho, menu e progresso ---------- */
  const header = $('#siteHeader');
  const toggleBtn = $('.menu-toggle');
  const nav = $('#primary-nav');
  const progress = $('[data-progress]');
  const mobileCta = $('.mobile-cta');
  let menuOpen = false;
  let lastY = window.scrollY;
  let ticking = false;

  function setMenu(open) {
    menuOpen = open;
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    if (open) header.classList.remove('is-hidden');
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('is-locked', open);
  }

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    if (!menuOpen) {
      if (y > 480 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 480) header.classList.remove('is-hidden');
    }
    if (Math.abs(y - lastY) > 6) lastY = y;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    mobileCta.classList.toggle('is-visible', y > window.innerHeight * 0.7);
    ticking = false;
  }

  function initHeader() {
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    }, { passive: true });

    toggleBtn.addEventListener('click', () => setMenu(!menuOpen));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });
  }

  /* ---------- Hero: 4 slides, imagem à direita ---------- */
  function initHero() {
    const hero = $('.hero');
    const slides = $$('.hero-slide', hero);
    const dotsWrap = $('[data-dots]');
    const INTERVAL = 6500;
    const holds = new Set();
    let current = 0;
    let timer = null;
    let startX = null;

    $('[data-total]').textContent = pad(slides.length);

    const dots = slides.map((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'hero-dot';
      d.setAttribute('aria-label', `Ver diapositivo ${i + 1}`);
      dotsWrap.append(d);
      return d;
    });

    function schedule() {
      clearTimeout(timer);
      if (reduceMotion || holds.size) return;
      timer = setTimeout(() => goTo(current + 1), INTERVAL);
    }

    function hold(reason) {
      holds.add(reason);
      clearTimeout(timer);
      hero.classList.add('is-paused');
    }

    function release(reason) {
      holds.delete(reason);
      if (!holds.size) {
        hero.classList.remove('is-paused');
        schedule();
      }
    }

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === current;
        s.classList.toggle('is-active', on);
        s.inert = !on;
        s.setAttribute('aria-hidden', String(!on));
      });
      dots.forEach((d, k) => {
        d.classList.toggle('is-active', k === current);
        d.setAttribute('aria-current', String(k === current));
      });
      $('[data-current]', hero).textContent = pad(current + 1);
      schedule();
    }

    $('[data-prev]').addEventListener('click', () => goTo(current - 1));
    $('[data-next]').addEventListener('click', () => goTo(current + 1));
    dots.forEach((d, k) => d.addEventListener('click', () => goTo(k)));

    hero.addEventListener('keydown', (e) => {
      if (e.target.closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') goTo(current + 1);
      if (e.key === 'ArrowLeft') goTo(current - 1);
    });

    /* Arrastar com o dedo ou o rato para mudar de diapositivo */
    const slidesEl = $('[data-slides]');
    slidesEl.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    slidesEl.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) goTo(dx < 0 ? current + 1 : current - 1);
    });
    slidesEl.addEventListener('pointercancel', () => { startX = null; });

    hero.addEventListener('mouseenter', () => hold('hover'));
    hero.addEventListener('mouseleave', () => release('hover'));
    hero.addEventListener('focusin', () => hold('focus'));
    hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) release('focus'); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hold('hidden');
      else release('hidden');
    });

    goTo(0);
  }

  /* ---------- Faixa em movimento ---------- */
  function initMarquee() {
    const track = $('[data-marquee]');
    track.innerHTML += track.innerHTML; // duplica o conteúdo para o ciclo ser contínuo
    if (reduceMotion || !track.animate) return;

    const anim = track.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
      { duration: 34000, iterations: Infinity }
    );

    /* A faixa acelera quando a página é deslocada e volta ao ritmo normal */
    let boost = 0;
    let rate = 1;
    let lastScroll = window.scrollY;
    window.addEventListener('scroll', () => {
      const delta = Math.abs(window.scrollY - lastScroll);
      lastScroll = window.scrollY;
      boost = Math.min(3, boost + delta * 0.02);
    }, { passive: true });

    track.addEventListener('mouseenter', () => anim.pause());
    track.addEventListener('mouseleave', () => anim.play());

    (function loop() {
      boost *= 0.95;
      rate += (1 + boost - rate) * 0.08;
      anim.playbackRate = rate;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Inclinação 3D (pilares, cartões, contactos) ---------- */
  function initTilt() {
    if (!finePointer) return;
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest?.('[data-tilt]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--rx', `${(-py * 8).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(px * 10).toFixed(2)}deg`);
    });
    document.addEventListener('pointerout', (e) => {
      const el = e.target.closest?.('[data-tilt]');
      if (el && !el.contains(e.relatedTarget)) {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
      }
    });
  }

  /* ---------- Produtos: cartões, filtros e diálogo ---------- */
  const grid = $('[data-products]');
  let activeFilter = 'todos';

  function cardHTML(p, i) {
    return `
      <article class="card reveal" data-tilt style="--d:${i % 3}">
        <div class="card-swatch sw-${p.cor}" data-open="${p.id}" role="button" tabindex="0" aria-label="Ver ${p.nome}">${p.rotulo}</div>
        <div class="card-body">
          <span class="card-cat">${p.categoria}</span>
          <h3>${p.nome}</h3>
          <p>${p.descricao}</p>
          <div class="card-foot">
            <span class="card-price">${money(p.preco)}</span>
            <div class="card-actions">
              <button class="btn-ghost small" type="button" data-open="${p.id}">Ver</button>
              <button class="btn small" type="button" data-add="${p.id}">Adicionar</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const list = PRODUTOS.filter((p) => activeFilter === 'todos' || p.categoria === activeFilter);
    grid.innerHTML = list.map(cardHTML).join('');
    reveal($$('.card', grid));
  }

  function initProducts() {
    $$('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        $$('[data-filter]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderProducts();
      });
    });

    grid.addEventListener('click', (e) => {
      const add = e.target.closest('[data-add]');
      if (add) {
        addToCart(add.dataset.add);
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) openDialog(open.dataset.open);
    });

    grid.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card-swatch')) {
        e.preventDefault();
        openDialog(e.target.dataset.open);
      }
    });
  }

  const dlg = $('[data-dialog]');
  let dlgId = null;
  let dlgQty = 1;

  function updateDlgQty() {
    $('[data-dlg-qty]', dlg).textContent = dlgQty;
  }

  function openDialog(id) {
    const p = findProduct(id);
    if (!p) return;
    dlgId = id;
    dlgQty = 1;
    const sw = $('[data-dlg-swatch]', dlg);
    sw.className = `dialog-swatch sw-${p.cor}`;
    sw.textContent = p.rotulo;
    $('[data-dlg-cat]', dlg).textContent = p.categoria;
    $('[data-dlg-name]', dlg).textContent = p.nome;
    $('[data-dlg-desc]', dlg).textContent = p.descricao;
    $('[data-dlg-price]', dlg).textContent = money(p.preco);
    updateDlgQty();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function initDialog() {
    $('[data-dlg-plus]', dlg).addEventListener('click', () => { dlgQty = Math.min(20, dlgQty + 1); updateDlgQty(); });
    $('[data-dlg-minus]', dlg).addEventListener('click', () => { dlgQty = Math.max(1, dlgQty - 1); updateDlgQty(); });
    $('[data-dlg-add]', dlg).addEventListener('click', () => {
      addToCart(dlgId, dlgQty);
      dlg.close();
    });
    $('[data-dialog-close]', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Pedido (carrinho) ---------- */
  const cartList = $('[data-cart]');
  const cartTotal = $('[data-cart-total]');
  const countEls = $$('[data-cart-count]');
  let cart = [];

  function addToCart(id, qty = 1) {
    const p = findProduct(id);
    if (!p) return;
    const item = cart.find((i) => i.id === id);
    if (item) item.qty += qty;
    else cart.push({ id, qty });
    renderCart();

    const btn = $('.nav-cta');
    btn.classList.remove('bump');
    void btn.offsetWidth;
    btn.classList.add('bump');
    toast(`${p.nome} adicionado ao pedido.`);
  }

  function changeQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty < 1) cart = cart.filter((i) => i.id !== id);
    renderCart();
  }

  function renderCart() {
    if (!cart.length) {
      cartList.innerHTML = '<li class="cart-empty">O seu pedido está vazio. Escolha produtos na secção Produtos.</li>';
    } else {
      cartList.innerHTML = cart.map((i) => {
        const p = findProduct(i.id);
        return `
          <li>
            <div class="cart-thumb sw-${p.cor}">${p.rotulo}</div>
            <div class="cart-info">
              <b>${p.nome}</b>
              <small>${money(p.preco)} × ${i.qty} = ${money(p.preco * i.qty)}</small>
            </div>
            <div class="cart-qty">
              <button class="qty-btn" type="button" data-qty="-1" data-id="${p.id}" aria-label="Diminuir ${p.nome}">&minus;</button>
              <span>${i.qty}</span>
              <button class="qty-btn" type="button" data-qty="1" data-id="${p.id}" aria-label="Aumentar ${p.nome}">+</button>
              <button class="cart-remove" type="button" data-remove="${p.id}">Remover</button>
            </div>
          </li>`;
      }).join('');
    }

    const total = cart.reduce((s, i) => s + findProduct(i.id).preco * i.qty, 0);
    const count = cart.reduce((s, i) => s + i.qty, 0);
    cartTotal.textContent = money(total);
    countEls.forEach((el) => { el.textContent = count; });
  }

  function initCart() {
    cartList.addEventListener('click', (e) => {
      const q = e.target.closest('[data-qty]');
      if (q) {
        changeQty(q.dataset.id, Number(q.dataset.qty));
        return;
      }
      const r = e.target.closest('[data-remove]');
      if (r) {
        cart = cart.filter((i) => i.id !== r.dataset.remove);
        renderCart();
      }
    });
    renderCart();
  }

  /* ---------- Passos "Como encomendar" ---------- */
  const STEPS = [
    { title: 'Escolha', text: 'Navegue pelos produtos e escolha as trufas, os cupcakes ou o chocolate que quer. Pode juntar quantas peças precisar.' },
    { title: 'Personalize', text: 'Indique a quantidade, a embalagem para oferecer e uma dedicatória, se quiser. Combinamos os detalhes consigo.' },
    { title: 'Confirme', text: 'Envie o pedido com o seu nome e telefone. Confirmamos por telefone ou email antes de preparar.' },
    { title: 'Recolha', text: 'Levante a encomenda no dia e na hora escolhidos. Caso tenha dúvidas, estamos disponíveis para ajudar.' }
  ];

  function initSteps() {
    const buttons = $$('[data-step]');
    const detail = $('[data-step-detail]');

    function show(i) {
      buttons.forEach((b, k) => {
        const on = k === i;
        b.setAttribute('aria-pressed', String(on));
        b.parentElement.classList.toggle('is-active', on);
      });
      $('[data-step-title]').textContent = STEPS[i].title;
      $('[data-step-text]').textContent = STEPS[i].text;
      detail.classList.remove('is-changing');
      void detail.offsetWidth;
      detail.classList.add('is-changing');
    }

    buttons.forEach((b, k) => b.addEventListener('click', () => show(k)));

    /* Setas do teclado entre passos */
    buttons.forEach((b, k) => b.addEventListener('keydown', (e) => {
      let n = null;
      if (e.key === 'ArrowRight') n = (k + 1) % buttons.length;
      else if (e.key === 'ArrowLeft') n = (k - 1 + buttons.length) % buttons.length;
      if (n !== null) {
        e.preventDefault();
        show(n);
        buttons[n].focus();
      }
    }));

    show(0);
  }

  /* ---------- Ocasiões: só um painel aberto de cada vez ---------- */
  function initAccordion() {
    const items = $$('[data-accordion] details');
    items.forEach((d) => {
      d.addEventListener('toggle', () => {
        if (!d.open) return;
        items.forEach((o) => { if (o !== d) o.open = false; });
      });
    });
  }

  /* ---------- Formulário de encomenda ---------- */
  const form = $('[data-order]');
  const dateInput = $('[data-o-date]');
  const timeSel = $('[data-o-time]');
  const nameInput = $('[data-o-name]');
  const phoneInput = $('[data-o-phone]');
  const noteEl = $('[data-o-note]');

  function setError(field, msg) {
    if (!field) return;
    const err = field.querySelector('.error');
    if (err) err.textContent = msg;
    field.classList.toggle('has-error', !!msg);
  }

  function clearError(field) {
    setError(field, '');
  }

  function initOrder() {
    dateInput.min = todayISO();

    [nameInput, phoneInput, dateInput, timeSel].forEach((input) => {
      input.addEventListener('input', () => clearError(input.closest('.field')));
      input.addEventListener('change', () => clearError(input.closest('.field')));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      if (!cart.length) {
        noteEl.textContent = 'Adicione pelo menos um produto antes de enviar.';
        return;
      }

      const name = nameInput.value.trim();
      const phone = phoneInput.value.replace(/[\s()-]/g, '');
      const dateMsg = !dateInput.value ? 'Escolha um dia.'
        : (dateInput.value < todayISO() ? 'Escolha um dia a partir de hoje.' : '');

      const checks = [
        [nameInput.closest('.field'), name.length >= 2 ? '' : 'Indique o seu nome.'],
        [phoneInput.closest('.field'), /^\+?\d{9,15}$/.test(phone) ? '' : 'Telefone inválido (9 dígitos ou mais).'],
        [dateInput.closest('.field'), dateMsg],
        [timeSel.closest('.field'), timeSel.value ? '' : 'Escolha uma hora.']
      ];

      let first = null;
      checks.forEach(([field, msg]) => {
        setError(field, msg);
        if (msg && !first) first = field;
      });

      if (first) {
        noteEl.textContent = 'Revise os campos assinalados.';
        first.querySelector('input, select').focus();
        return;
      }

      noteEl.textContent = `Pedido recebido para ${fmtDate(dateInput.value)}, às ${timeSel.value}. Confirmamos por telefone ou email.`;
      toast('Pedido enviado. Confirmamos em breve.');
      cart = [];
      renderCart();
      form.reset();
      dateInput.min = todayISO();
    });
  }

  /* ---------- Cursor personalizado (só com rato) ---------- */
  function initCursor() {
    if (!finePointer) return;
    const cur = $('[data-cursor]');
    document.documentElement.classList.add('cursor-on');

    let x = -100;
    let y = -100;
    let cx = -100;
    let cy = -100;

    window.addEventListener('pointermove', (e) => {
      x = e.clientX;
      y = e.clientY;
      cur.classList.toggle('is-hover', !!e.target.closest?.('a, button, .card-swatch'));
    }, { passive: true });

    (function loop() {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      cur.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Botões magnéticos (só com rato) ---------- */
  function initMagnetic() {
    if (!finePointer) return;
    document.addEventListener('pointermove', (e) => {
      const m = e.target.closest?.('.magnetic');
      if (!m) return;
      const r = m.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.25;
      const dy = (e.clientY - r.top - r.height / 2) * 0.25;
      m.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    document.addEventListener('pointerout', (e) => {
      const m = e.target.closest?.('.magnetic');
      if (m && !m.contains(e.relatedTarget)) m.style.transform = '';
    });
  }

  /* ---------- Secção ativa no menu ---------- */
  function initSectionNav() {
    if (!('IntersectionObserver' in window)) return;
    const navLinks = $$('.primary-nav > a:not(.nav-cta)');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => io.observe(s));
  }

  /* ---------- Arranque ---------- */
  function init() {
    reveal($$('.reveal'));
    initHeader();
    initHero();
    initMarquee();
    initTilt();
    initProducts();
    initDialog();
    initCart();
    initSteps();
    initAccordion();
    initOrder();
    initCursor();
    initMagnetic();
    initSectionNav();
    renderProducts();
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();