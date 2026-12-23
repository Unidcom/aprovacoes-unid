/* SP< Protection — interações do site */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LANG = (doc.getAttribute('lang') || 'pt-BR').slice(0, 2);
  var LOCALE = LANG === 'en' ? 'en-US' : LANG === 'es' ? 'es-ES' : 'pt-BR';
  var EN = LANG === 'en';

  /* Navegação: fica sólida ao rolar (ou sempre, em páginas com hero claro) */
  var nav = document.querySelector('.nav');
  if (nav) {
    var alwaysSolid = nav.hasAttribute('data-solid');
    var onScroll = function () {
      nav.classList.toggle('is-solid', alwaysSolid || window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = nav.querySelector('.nav__toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.querySelectorAll('.nav__menu a').forEach(function (a) {
        a.addEventListener('click', function () { nav.classList.remove('is-open'); });
      });
    }
  }

  /* Texto dinâmico do hero: "a sua dental" → "o seu hospital" → ... */
  /* Efeito de escrita: digita, pausa, apaga e digita a próxima */
  document.querySelectorAll('[data-rotator]').forEach(function (el) {
    var words = Array.prototype.map.call(el.querySelectorAll('span'), function (s) { return s.textContent.trim(); });
    if (!words.length) return;
    el.innerHTML = '<span class="typed"></span><span class="caret"></span>';
    var typed = el.querySelector('.typed');
    if (reduceMotion) { typed.textContent = words[0]; return; }
    var w = 0, n = 0, deleting = false;
    var TYPE = 75, DELETE = 38, HOLD = 1900, GAP = 380;
    var tick = function () {
      var word = words[w];
      if (!deleting) {
        n++;
        typed.textContent = word.slice(0, n);
        el.classList.add('is-typing');
        if (n === word.length) { deleting = true; el.classList.remove('is-typing'); return setTimeout(tick, HOLD); }
        return setTimeout(tick, TYPE + Math.random() * 40);
      }
      n--;
      typed.textContent = word.slice(0, n);
      el.classList.add('is-typing');
      if (n === 0) { deleting = false; w = (w + 1) % words.length; el.classList.remove('is-typing'); return setTimeout(tick, GAP); }
      setTimeout(tick, DELETE);
    };
    setTimeout(tick, 600);
  });

  /* Revelar ao rolar + ativar a linha do tempo */
  var revealEls = document.querySelectorAll('.reveal, .timeline');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Contador: os números sobem de 0 até o valor quando entram na tela */
  var counters = document.querySelectorAll('.stat__value, .impact__big, .prod b, .growth b');
  var parseNum = function (el) {
    var txt = el.textContent;
    /* pt/es: 6.500 e 57,3 · en: 6,500 e 57.3 */
    var m = EN ? txt.match(/\d[\d,]*(\.\d+)?/) : txt.match(/\d[\d.]*(,\d+)?/);
    if (!m) return null;
    var dec = m[1] ? m[1].length - 1 : 0;
    var value = EN ? parseFloat(m[0].replace(/,/g, '')) : parseFloat(m[0].replace(/\./g, '').replace(',', '.'));
    return { pre: txt.slice(0, m.index), post: txt.slice(m.index + m[0].length), value: value, dec: dec, final: txt };
  };
  var fmt = function (n, dec) {
    return n.toLocaleString(LOCALE, { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: n >= 10000 || LANG !== 'es' });
  };
  var runCounter = function (el) {
    var d = el._count;
    if (!d) return;
    var dur = 1500, t0 = null;
    var step = function (t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = d.pre + fmt(d.value * eased, d.dec) + d.post;
      if (k < 1) requestAnimationFrame(step); else el.textContent = d.final;
    };
    requestAnimationFrame(step);
  };
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) {
      var d = parseNum(el);
      if (!d) return;
      el._count = d;
      el.classList.add('is-counting');
      el.textContent = d.pre + fmt(0, d.dec) + d.post;
      cio.observe(el);
    });
  }

  /* Vídeos: só tocam quando visíveis (economia de bateria/dados) */
  var videos = document.querySelectorAll('video[data-autoplay]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduceMotion) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else { v.pause(); }
      });
    }, { threshold: 0.1 });
    videos.forEach(function (v) { vio.observe(v); });
  }

  /* Efeito 3D (tilt) nos cards e mídias com [data-tilt] */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 6;
      el.addEventListener('mousemove', function (ev) {
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5;
        var y = (ev.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'rotateY(' + (x * max) + 'deg) rotateX(' + (-y * max) + 'deg) translateY(-4px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* Carrossel da linha do tempo (setas + rolagem nativa) */
  document.querySelectorAll('[data-carousel]').forEach(function (c) {
    var track = c.querySelector('[data-track]');
    var prev = c.querySelector('[data-prev]');
    var next = c.querySelector('[data-next]');
    if (!track) return;
    var step = function (dir) {
      var card = track.firstElementChild;
      var w = card ? card.getBoundingClientRect().width + 20 : 300;
      track.scrollBy({ left: dir * w, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    var update = function () {
      if (prev) prev.disabled = track.scrollLeft < 8;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    };
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* Imagens ainda não entregues: remove o <img> quebrado e mantém o placeholder */
  document.querySelectorAll('img[data-pending]').forEach(function (img) {
    var drop = function () { img.remove(); };
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener('error', drop);
  });

  /* Filtros visuais (produtos/blog) */
  document.querySelectorAll('[data-filters]').forEach(function (group) {
    var target = document.querySelector(group.getAttribute('data-filters'));
    group.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button');
      if (!btn) return;
      group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      if (!target) return;
      var f = btn.getAttribute('data-filter');
      target.querySelectorAll('[data-tags]').forEach(function (card) {
        var show = f === 'all' || card.getAttribute('data-tags').split(' ').indexOf(f) > -1;
        card.hidden = !show;
      });
    });
  });

  /* Miniaturas da galeria do produto */
  document.querySelectorAll('.gallery__thumbs').forEach(function (g) {
    g.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var main = g.parentElement.querySelector('[data-gallery-main]');
      var src = b.getAttribute('data-src');
      if (main && src) main.src = src;
    });
  });

  /* Fale conosco: intenção antes dos dados */
  var intentForm = document.querySelector('[data-intent-form]');
  if (intentForm) {
    var panels = intentForm.querySelectorAll('[data-for]');
    var title = intentForm.querySelector('[data-intent-title]');
    var titles = {
      pt: { produto: 'Conte qual produto você procura.', parceria: 'Vamos conversar sobre parceria.', outro: 'Como podemos ajudar?' },
      en: { produto: 'Tell us which product you are looking for.', parceria: 'Let’s talk about a partnership.', outro: 'How can we help?' },
      es: { produto: 'Cuéntenos qué producto busca.', parceria: 'Hablemos de una alianza comercial.', outro: '¿Cómo podemos ayudarle?' }
    }[LANG] || {};
    var setIntent = function (intent, scroll) {
      document.querySelectorAll('[data-intent]').forEach(function (c) {
        c.setAttribute('aria-pressed', c.getAttribute('data-intent') === intent ? 'true' : 'false');
      });
      intentForm.hidden = false;
      var empty = document.querySelector('[data-intent-empty]');
      if (empty) empty.hidden = true;
      intentForm.setAttribute('data-current', intent);
      panels.forEach(function (p) {
        var show = p.getAttribute('data-for').split(' ').indexOf(intent) > -1;
        p.hidden = !show;
        p.querySelectorAll('input,select,textarea').forEach(function (f) { f.disabled = !show; });
      });
      var hidden = intentForm.querySelector('input[name="motivo"]');
      if (hidden) hidden.value = intent;
      if (title) title.textContent = titles[intent] || titles.outro;
      if (scroll) intentForm.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    };
    document.querySelectorAll('[data-intent]').forEach(function (c) {
      c.addEventListener('click', function (ev) { ev.preventDefault(); setIntent(c.getAttribute('data-intent'), true); });
    });
    var applyHash = function (scroll) {
      var fromHash = (location.hash.match(/intencao=(\w+)/) || [])[1];
      if (fromHash) setIntent(fromHash, scroll);
    };
    applyHash(false);
    window.addEventListener('hashchange', function () { applyHash(true); });
    intentForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = intentForm.querySelector('[data-success]');
      if (ok) { ok.hidden = false; ok.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
  }

  /* Aplicações: abas por segmento, janela de produto e mapa */
  var explorer = document.querySelector('[data-explorer]');
  var selectSeg = function () {};
  if (explorer) {
    var tabs = explorer.querySelectorAll('[role="tab"]');
    var panels = explorer.querySelectorAll('[role="tabpanel"]');
    var bar = explorer.querySelector('.apl-tabs__inner');
    var navH = function () { return nav ? nav.getBoundingClientRect().height : 0; };
    var currentSeg = null;
    var ink = null;
    if (bar) {
      ink = document.createElement('span');
      ink.className = 'apl-tabs__ink';
      ink.setAttribute('aria-hidden', 'true');
      bar.insertBefore(ink, bar.firstChild);
      bar.classList.add('has-ink');
    }
    var moveInk = function () {
      var t = explorer.querySelector('[role="tab"][aria-selected="true"]');
      if (!ink || !t) return;
      ink.style.width = t.offsetWidth + 'px';
      ink.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    };
    selectSeg = function (seg, opts) {
      opts = opts || {};
      var tab = explorer.querySelector('[role="tab"][data-seg="' + seg + '"]');
      if (!tab) return;
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) {
        var on = p.getAttribute('data-panel') === seg;
        p.hidden = !on;
        if (on && currentSeg !== null && currentSeg !== seg && !reduceMotion) {
          p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering');
        }
      });
      currentSeg = seg;
      moveInk();
      if (bar) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (opts.focus) tab.focus();
      if (opts.hash && history.replaceState) history.replaceState(null, '', '#' + seg);
      if (opts.scroll) {
        var top = explorer.getBoundingClientRect().top + window.scrollY - navH();
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };
    var fromHash = location.hash.slice(1);
    var startTab = explorer.querySelector('[role="tab"][data-seg="' + fromHash + '"]');
    selectSeg(startTab ? fromHash : tabs[0].getAttribute('data-seg'));
    if (startTab) setTimeout(function () { selectSeg(fromHash, { scroll: true }); }, 60);
    if (ink) {
      /* liga a animação só depois da 1ª posição; reposiciona quando as fontes carregam ou a tela muda */
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (!reduceMotion) ink.classList.add('is-ready'); }); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);
      window.addEventListener('resize', moveInk);
      window.addEventListener('load', moveInk);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectSeg(t.getAttribute('data-seg'), { hash: true }); });
      t.addEventListener('keydown', function (ev) {
        var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        selectSeg(n.getAttribute('data-seg'), { focus: true, hash: true });
      });
    });
    document.querySelectorAll('[data-seg-link]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        selectSeg(a.getAttribute('data-seg-link'), { scroll: true, hash: true });
      });
    });
    window.addEventListener('hashchange', function () { selectSeg(location.hash.slice(1), { scroll: true }); });

    var map = document.querySelector('[data-map]');
    if (map) {
      map.addEventListener('mouseover', function (ev) {
        var c = ev.target.closest('[data-col]');
        map.setAttribute('data-hl', c ? c.getAttribute('data-col') : '');
      });
      map.addEventListener('mouseleave', function () { map.setAttribute('data-hl', ''); });
      map.querySelectorAll('thead [data-col]').forEach(function (th) {
        th.addEventListener('click', function () { selectSeg(th.getAttribute('data-col'), { scroll: true, hash: true }); });
      });
    }
  }

  var dlg = document.querySelector('[data-pdialog]');
  if (dlg) {
    /* Preenche um container com o conteúdo do <template data-product> */
    var fillProduct = function (box, key, onSeg) {
      var tpl = document.querySelector('template[data-product="' + key + '"]');
      if (!tpl) return null;
      box.innerHTML = '';
      box.appendChild(tpl.content.cloneNode(true));
      var segs = box.querySelector('[data-pd-segs]');
      if (segs) segs.getAttribute('data-pd-segs').split(' ').forEach(function (s) {
        var tab = document.querySelector('[role="tab"][data-seg="' + s + '"]');
        if (!tab) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = tab.querySelector('svg').outerHTML + '<span></span>';
        b.querySelector('span').textContent = tab.querySelector('span').textContent;
        b.addEventListener('click', function () { onSeg(s); });
        segs.appendChild(b);
      });
      return tpl;
    };
    var swapAnim = function (el) {
      if (reduceMotion) return;
      el.classList.remove('is-swapping'); void el.offsetWidth; el.classList.add('is-swapping');
    };

    /* Janela (usada pelo mapa) */
    var pdContent = dlg.querySelector('[data-pd-content]');
    var pdCount = dlg.querySelector('[data-pd-count]');
    var pdCatalog = dlg.querySelector('[data-pd-catalog]');
    var pdNav = dlg.querySelector('.pdialog__nav');
    var pdList = [], pdIdx = 0, lastFocus = null;
    var closeDlg = function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
    var renderPd = function (swap) {
      var tpl = fillProduct(pdContent, pdList[pdIdx], function (s) { closeDlg(); selectSeg(s, { scroll: true, hash: true }); });
      if (!tpl) return;
      pdCatalog.href = tpl.getAttribute('data-link');
      pdCount.textContent = (pdIdx + 1) + ' / ' + pdList.length;
      pdNav.style.visibility = pdList.length > 1 ? '' : 'hidden';
      pdContent.scrollTop = 0;
      if (swap) swapAnim(pdContent);
    };
    var openPd = function (key) {
      var scope = document.querySelector('[data-map]') || document;
      pdList = Array.prototype.map.call(scope.querySelectorAll('[data-open]'), function (b) { return b.getAttribute('data-open'); });
      pdIdx = Math.max(0, pdList.indexOf(key));
      renderPd(false);
      lastFocus = document.activeElement;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      document.body.classList.add('has-dialog');
    };
    var stepPd = function (d) { pdIdx = (pdIdx + d + pdList.length) % pdList.length; renderPd(true); };
    dlg.querySelector('[data-pd-close]').addEventListener('click', closeDlg);
    dlg.querySelector('[data-pd-prev]').addEventListener('click', function () { stepPd(-1); });
    dlg.querySelector('[data-pd-next]').addEventListener('click', function () { stepPd(1); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) closeDlg(); });
    dlg.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') stepPd(1);
      if (ev.key === 'ArrowLeft') stepPd(-1);
    });
    dlg.addEventListener('close', function () {
      document.body.classList.remove('has-dialog');
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    });

    /* Detalhe que abre embaixo da linha do produto, dentro do painel */
    var det = document.createElement('div');
    det.className = 'apl-detail';
    det.id = 'apl-detail';
    det.setAttribute('role', 'region');
    det.innerHTML = '<span class="apl-detail__arrow" aria-hidden="true"></span><div class="apl-detail__clip"><div class="apl-detail__shell"><div class="pdialog__content apl-detail__content" data-det-content></div></div></div>';
    var detShell = det.querySelector('.apl-detail__shell');
    var detContent = det.querySelector('[data-det-content]');
    var detClose = dlg.querySelector('[data-pd-close]').cloneNode(true);
    detClose.className = 'pdialog__close';
    detShell.insertBefore(detClose, detContent);
    var detFoot = dlg.querySelector('.pdialog__foot').cloneNode(true);
    detShell.appendChild(detFoot);
    var detCount = detFoot.querySelector('[data-pd-count]');
    var detCatalog = detFoot.querySelector('[data-pd-catalog]');
    var detCard = null;

    var cardsOf = function (grid) { return Array.prototype.slice.call(grid.querySelectorAll('.apl-prod')); };
    var placeDetail = function (card) {
      var grid = card.parentNode;
      var wasHere = det.parentNode === grid;
      if (wasHere) grid.removeChild(det);
      var cards = cardsOf(grid);
      var top = card.offsetTop, last = card;
      cards.forEach(function (c) { if (c.offsetTop === top) last = c; });
      var sameRow = wasHere && det._row === top;
      grid.insertBefore(det, last.nextSibling);
      det._row = top;
      var arrow = det.querySelector('.apl-detail__arrow');
      arrow.style.left = (card.offsetLeft + card.offsetWidth / 2) + 'px';
      return sameRow;
    };
    var closeDetail = function (focusBack) {
      if (!detCard) return;
      var card = detCard;
      detCard = null;
      card.classList.remove('is-active');
      card.setAttribute('aria-expanded', 'false');
      card.parentNode.classList.remove('has-active');
      det.classList.remove('is-open');
      var done = function () { if (!detCard && det.parentNode) det.parentNode.removeChild(det); };
      if (reduceMotion) done(); else setTimeout(done, 450);
      if (focusBack) card.focus({ preventScroll: true });
    };
    var openDetail = function (card) {
      if (detCard === card) { closeDetail(true); return; }
      if (detCard) { detCard.classList.remove('is-active'); detCard.setAttribute('aria-expanded', 'false'); }
      var wasOpen = !!detCard && det.parentNode === card.parentNode;
      var sameRow = placeDetail(card);
      detCard = card;
      card.classList.add('is-active');
      card.setAttribute('aria-expanded', 'true');
      card.parentNode.classList.add('has-active');
      var tpl = fillProduct(detContent, card.getAttribute('data-open'), function (s) { closeDetail(false); selectSeg(s, { scroll: true, hash: true }); });
      if (tpl) detCatalog.href = tpl.getAttribute('data-link');
      var cards = cardsOf(card.parentNode);
      detCount.textContent = (cards.indexOf(card) + 1) + ' / ' + cards.length;
      det.setAttribute('aria-label', card.querySelector('b').textContent);
      if (wasOpen && sameRow) {
        swapAnim(detContent);
      } else {
        det.classList.remove('is-open');
        void det.offsetWidth;
        det.classList.add('is-open');
      }
      setTimeout(function () {
        var r = det.getBoundingClientRect();
        var cardTop = card.getBoundingClientRect().top - navH() - 80;
        var dy = 0;
        if (r.bottom > window.innerHeight - 24) dy = Math.min(r.bottom - window.innerHeight + 24, cardTop);
        else if (cardTop < 0) dy = cardTop;
        if (dy) window.scrollTo({ top: window.scrollY + dy, behavior: reduceMotion ? 'auto' : 'smooth' });
      }, wasOpen ? 60 : 380);
    };
    var stepDetail = function (d) {
      if (!detCard) return;
      var cards = cardsOf(detCard.parentNode);
      openDetail(cards[(cards.indexOf(detCard) + d + cards.length) % cards.length]);
    };
    document.querySelectorAll('.apl-prod[data-from]').forEach(function (c) {
      c.setAttribute('aria-expanded', 'false');
      c.setAttribute('aria-controls', 'apl-detail');
    });
    detClose.addEventListener('click', function () { closeDetail(true); });
    detFoot.querySelector('[data-pd-prev]').addEventListener('click', function () { stepDetail(-1); });
    detFoot.querySelector('[data-pd-next]').addEventListener('click', function () { stepDetail(1); });
    det.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeDetail(true);
      if (ev.key === 'ArrowRight') stepDetail(1);
      if (ev.key === 'ArrowLeft') stepDetail(-1);
    });
    var rz;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () { if (detCard) placeDetail(detCard); }, 150);
    });
    var baseSelect = selectSeg;
    selectSeg = function (seg, opts) { closeDetail(false); baseSelect(seg, opts); };

    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-open]');
      if (!b || dlg.contains(b) || det.contains(b)) return;
      if (b.hasAttribute('data-from')) openDetail(b); else openPd(b.getAttribute('data-open'));
    });
  }

  /* Aplicações: carrossel de fotos por segmento (ambiente -> detalhe) */
  document.querySelectorAll('[data-car]').forEach(function (car) {
    var slides = car.querySelectorAll('.apl-car__slide');
    var caps = car.querySelectorAll('.apl-car__caps span');
    var dotsBox = car.querySelector('.apl-car__dots');
    var bar = car.querySelector('.apl-car__bar');
    if (slides.length < 2) { if (bar) bar.querySelector('.apl-car__nav').hidden = true; return; }
    var idx = 0, timer = null, visible = false, paused = false;
    var dots = Array.prototype.map.call(slides, function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', caps[i] ? caps[i].textContent : String(i + 1));
      b.addEventListener('click', function () { go(i); restart(); });
      dotsBox.appendChild(b);
      return b;
    });
    var go = function (i) {
      idx = (i + slides.length) % slides.length;
      Array.prototype.forEach.call(slides, function (s, j) { s.classList.toggle('is-active', j === idx); });
      Array.prototype.forEach.call(caps, function (c, j) { c.classList.toggle('is-active', j === idx); });
      dots.forEach(function (d, j) { d.setAttribute('aria-current', j === idx ? 'true' : 'false'); });
      var next = slides[(idx + 1) % slides.length];
      if (next.loading === 'lazy') next.loading = 'eager';
    };
    var stop = function () { clearInterval(timer); timer = null; };
    var restart = function () {
      stop();
      if (!reduceMotion && visible && !paused) timer = setInterval(function () { go(idx + 1); }, 5500);
    };
    car.querySelector('[data-car-prev]').addEventListener('click', function () { go(idx - 1); restart(); });
    car.querySelector('[data-car-next]').addEventListener('click', function () { go(idx + 1); restart(); });
    car.addEventListener('mouseenter', function () { paused = true; restart(); });
    car.addEventListener('mouseleave', function () { paused = false; restart(); });
    car.addEventListener('focusin', function () { paused = true; restart(); });
    car.addEventListener('focusout', function () { paused = false; restart(); });
    car.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { go(idx + 1); restart(); }
      if (ev.key === 'ArrowLeft') { go(idx - 1); restart(); }
    });
    var shape = car.querySelector('.apl-row__shape');
    var x0 = null;
    shape.addEventListener('pointerdown', function (ev) { x0 = ev.clientX; });
    shape.addEventListener('pointerup', function (ev) {
      if (x0 === null) return;
      var dx = ev.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { go(idx + (dx < 0 ? 1 : -1)); restart(); }
    });
    shape.addEventListener('pointercancel', function () { x0 = null; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; restart(); }, { threshold: 0.4 }).observe(car);
    }
    go(0);
  });

  /* Catálogo: abre já filtrado com produtos.html#filtro=odonto */
  var filtro = (location.hash.match(/filtro=(\w+)/) || [])[1];
  if (filtro) {
    var fb = document.querySelector('[data-filters] [data-filter="' + filtro + '"]');
    if (fb) fb.click();
  }

  /* Newsletter: confirmação visual (envio real pendente de integração) */
  document.querySelectorAll('form[data-newsletter]').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var b = f.querySelector('button');
      if (b) b.textContent = f.getAttribute('data-done');
    });
  });

  /* Ano no rodapé */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
