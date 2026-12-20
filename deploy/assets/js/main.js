/* 하남보청기 언어학습연구소 — 공통 스크립트 */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 1. 툴팁: data-tip 또는 title 속성을 가진 모든 요소 ---------- */
  var tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); tip.id = 'site-tip';
  document.body.appendChild(tip);
  var tipTarget = null;

  function placeTip(el) {
    var r = el.getBoundingClientRect();
    var tr = tip.getBoundingClientRect();
    var side = el.getAttribute('data-tip-side') || (el.closest('.glass-dock') && innerWidth > 860 ? 'left' : 'top');
    tip.classList.remove('below', 'left');
    var x, y;
    if (side === 'left') {
      x = r.left - tr.width - 14; y = r.top + r.height / 2 - tr.height / 2;
      tip.classList.add('left');
    } else {
      x = r.left + r.width / 2 - tr.width / 2; y = r.top - tr.height - 10;
      if (y < 8) { y = r.bottom + 10; tip.classList.add('below'); }
    }
    var cx = Math.max(8, Math.min(x, innerWidth - tr.width - 8));
    tip.style.setProperty('--ax', (r.left + r.width / 2 - cx) + 'px');
    tip.style.left = cx + 'px'; tip.style.top = y + 'px';
  }
  function showTip(el) {
    if (el.hasAttribute('title')) { el.setAttribute('data-tip', el.getAttribute('title')); el.removeAttribute('title'); }
    var t = el.getAttribute('data-tip'); if (!t) return;
    tipTarget = el; tip.textContent = t;
    el.setAttribute('aria-describedby', 'site-tip');
    tip.classList.add('show'); placeTip(el);
  }
  function hideTip() {
    if (tipTarget) tipTarget.removeAttribute('aria-describedby');
    tipTarget = null; tip.classList.remove('show');
  }
  document.addEventListener('mouseover', function (e) {
    var el = e.target.closest('[data-tip],[title]');
    if (el && el !== tipTarget) showTip(el); else if (!el) hideTip();
  });
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest('[data-tip],[title]'); if (el) showTip(el);
  });
  document.addEventListener('focusout', hideTip);
  addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

  /* ---------- 2. 모바일 메뉴 ---------- */
  var toggle = $('.menu-toggle'), gnb = $('.gnb');
  if (toggle && gnb) toggle.addEventListener('click', function () {
    var open = gnb.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  /* ---------- 3. 맨 위로 ---------- */
  $$('[data-action="top"]').forEach(function (b) {
    b.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  });

  /* ---------- 4. 스크롤 등장 ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: .12 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- 5. 소리 흐름 캔버스 (왼쪽 → 오른쪽) ---------- */
  function soundFlow(canvas) {
    var ctx = canvas.getContext('2d'), w, h, dpr, t = 0, parts = [];
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size(); addEventListener('resize', size);
    var waves = [
      { a: 34, k: .010, s: 2.2, c: 'rgba(204,204,255,.55)', lw: 2 },
      { a: 22, k: .016, s: 2.8, c: 'rgba(163,163,204,.45)', lw: 1.5 },
      { a: 48, k: .006, s: 1.6, c: 'rgba(204,204,255,.25)', lw: 3 },
      { a: 14, k: .024, s: 3.4, c: 'rgba(255,255,255,.35)', lw: 1 }
    ];
    for (var i = 0; i < 60; i++) parts.push(newPart(true));
    function newPart(any) {
      return { x: any ? Math.random() * w : -20, y: h * (.3 + Math.random() * .45), v: .8 + Math.random() * 2.2, r: .8 + Math.random() * 2.4, p: Math.random() * 6.28 };
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      var mid = h * .55;
      waves.forEach(function (wv, idx) {
        ctx.beginPath();
        for (var x = 0; x <= w; x += 6) {
          // 왼쪽에서 오른쪽으로 진행하는 파동: sin(kx - ωt)
          var env = Math.sin(Math.PI * Math.min(1, x / w)) * .9 + .1;
          var pulse = .6 + .4 * Math.sin(t * .02 + idx);
          var y = mid + Math.sin(x * wv.k - t * wv.s * .02) * wv.a * env * pulse + Math.sin(x * wv.k * 2.3 - t * .05) * 4;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wv.c; ctx.lineWidth = wv.lw; ctx.stroke();
      });
      parts.forEach(function (p, i) {
        p.x += p.v; p.p += .05;
        var yy = p.y + Math.sin(p.x * .01 + p.p) * 10;
        var alpha = Math.sin(Math.PI * Math.min(1, Math.max(0, p.x / w)));
        ctx.beginPath(); ctx.arc(p.x, yy, p.r, 0, 6.283);
        ctx.fillStyle = 'rgba(230,230,255,' + (alpha * .8).toFixed(3) + ')'; ctx.fill();
        if (p.x > w + 20) parts[i] = newPart(false);
      });
      t++;
      if (!reduce) requestAnimationFrame(frame);
    }
    frame();
  }
  $$('canvas[data-soundflow]').forEach(soundFlow);

  /* ---------- 6. 히어로 모델 순환 (커졌다 작아지며 교체) ---------- */
  var stage = $('.stage');
  if (stage) {
    var slides = JSON.parse(stage.getAttribute('data-slides'));
    var model = $('.stage-model', stage), img = $('img', model);
    var capB = $('.stage-caption .b', stage), capM = $('.stage-caption .m', stage), capD = $('.stage-caption .d', stage);
    var dots = $('.stage-dots', stage), idx = 0;
    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-tip', s.brand + ' ' + s.model); b.setAttribute('aria-label', s.brand + ' ' + s.model + ' 보기');
      b.addEventListener('click', function () { go(i, true); });
      dots.appendChild(b);
    });
    function render() {
      var s = slides[idx];
      img.src = s.img; img.alt = s.brand + ' ' + s.model + ' 보청기';
      capB.textContent = s.brand; capM.textContent = s.model; capD.textContent = s.desc;
      model.setAttribute('data-tip', s.brand + ' ' + s.model + ' — 클릭하면 브랜드 상세로 이동');
      model.onclick = function () { location.href = s.href; };
      $$('button', dots).forEach(function (d, i) { d.classList.toggle('on', i === idx); });
    }
    function go(i, restart) {
      idx = (i + slides.length) % slides.length; render();
      if (restart) { model.style.animation = 'none'; void model.offsetWidth; model.style.animation = ''; }
    }
    model.style.cursor = 'pointer';
    model.addEventListener('animationiteration', function () { go(idx + 1); });
    if (reduce) setInterval(function () { go(idx + 1); }, 5000);
    render();
  }

  /* ---------- 7. 3D 회전 캐러셀 (보청기 종류) ---------- */
  var ring = $('.ring3d');
  if (ring) {
    var faces = $$('.face', ring), n = faces.length, step = 360 / n;
    // 궤도형 회전: 카드는 항상 정면을 보며 타원 궤도를 따라 돈다
    function layout(a) {
      var wrapW = ring.parentElement.offsetWidth;
      var Rx = Math.min(wrapW * .36, 420), Rz = 260;
      faces.forEach(function (f, i) {
        var th = (a + i * step) * Math.PI / 180;
        var x = Math.sin(th) * Rx, z = Math.cos(th) * Rz, depth = (Math.cos(th) + 1) / 2;
        f.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + ((1 - depth) * -30).toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(' + (Math.sin(th) * -18).toFixed(1) + 'deg)';
        f.style.opacity = (.45 + depth * .55).toFixed(2);
        f.style.filter = 'blur(' + ((1 - depth) * 2).toFixed(1) + 'px)';
        f.style.zIndex = Math.round(depth * 100);
        f.style.pointerEvents = depth > .35 ? 'auto' : 'none';
      });
    }
    var angle = 0, target = null, paused = false, dragging = false, lastX = 0, moved = 0;
    var wrap = ring.parentElement;
    wrap.addEventListener('mouseenter', function () { paused = true; });
    wrap.addEventListener('mouseleave', function () { paused = false; dragging = false; });
    wrap.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; moved = 0; });
    addEventListener('pointerup', function () { dragging = false; });
    wrap.addEventListener('pointermove', function (e) {
      if (!dragging) return; var dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); angle += dx * .35; target = null;
    });
    faces.forEach(function (f) {
      f.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); return; } location.href = f.getAttribute('data-href'); });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); location.href = f.getAttribute('data-href'); } });
    });
    $$('[data-rotate]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.getAttribute('data-rotate');
        target = Math.round(angle / step) * step - d * step;
      });
    });
    (function loop() {
      if (target !== null) { angle += (target - angle) * .12; if (Math.abs(target - angle) < .1) { angle = target; target = null; } }
      else if (!paused && !dragging && !reduce) angle -= .18;
      layout(angle);
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 8. 검사 종류: 클릭 시 상세 ---------- */
  var tabs = $$('.test-list [role="tab"]');
  if (tabs.length) {
    function selectTab(btn, push) {
      tabs.forEach(function (b) {
        var on = b === btn; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
        $('#' + b.getAttribute('aria-controls')).hidden = !on;
      });
      if (push) history.replaceState(null, '', '#' + btn.getAttribute('aria-controls'));
      if (innerWidth < 860 && push) $('#' + btn.getAttribute('aria-controls')).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { selectTab(b, true); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % tabs.length;
        if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (j !== null) { e.preventDefault(); tabs[j].focus(); selectTab(tabs[j], true); }
      });
    });
    var hash = location.hash.slice(1);
    var init = tabs.filter(function (b) { return b.getAttribute('aria-controls') === hash; })[0] || tabs[0];
    selectTab(init, false);
  }

  /* ---------- 9. 갤러리 라이트박스 ---------- */
  var lb = $('.lightbox');
  if (lb) {
    var lbImg = $('img', lb), lbCap = $('p', lb), lastFocus;
    $$('.gallery figure').forEach(function (fig) {
      fig.tabIndex = 0;
      function open() {
        var im = $('img', fig); lastFocus = fig;
        lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; lbCap.textContent = $('figcaption', fig).firstChild.textContent;
        lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); $('.close', lb).focus();
      }
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
    });
    function close() { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus(); }
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.close')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
  }

  /* ---------- 10. 상담 예약 폼 ---------- */
  var form = $('#reserve-form');
  if (form) {
    var dateEl = $('#r-date', form);
    if (dateEl) dateEl.min = new Date().toISOString().slice(0, 10);
    function check(el) {
      var err = $('#' + el.id + '-err'), msg = '';
      if (el.required && !el.value.trim()) msg = '이 항목을 입력해 주세요.';
      else if (el.type === 'tel' && el.value && !/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(el.value.trim())) msg = '연락 가능한 번호 형식(예: 010-1234-5678)으로 입력해 주세요.';
      else if (el.id === 'r-date' && el.value && new Date(el.value).getDay() === 0) msg = '일요일은 휴무입니다. 다른 날짜를 선택해 주세요.';
      if (err) err.textContent = msg; el.setAttribute('aria-invalid', !!msg);
      return !msg;
    }
    $$('input,select,textarea', form).forEach(function (el) {
      el.addEventListener('blur', function () { check(el); });
      el.addEventListener('input', function () { var e = $('#' + el.id + '-err'); if (e && e.textContent) check(el); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = $$('input,select,textarea', form).map(check).every(Boolean);
      if (!ok) { var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      var name = $('#r-name', form).value.trim();
      var done = $('.form-done');
      done.innerHTML = '<strong>' + name.replace(/[<>&]/g, '') + '님, 예약 요청이 접수되었습니다.</strong><br>센터에서 확인 후 연락드려 일정을 확정합니다. 급하신 경우 <a href="tel:031-793-0766">031-793-0766</a>으로 전화 주세요.';
      done.classList.add('show'); form.reset(); done.focus();
    });
  }

  /* ---------- 11. 카드 마우스 틸트 ---------- */
  if (!reduce && matchMedia('(hover:hover)').matches) {
    $$('.tilt').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(800px) rotateX(' + (-y * 6) + 'deg) rotateY(' + (x * 8) + 'deg) translateY(-6px)';
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
  }
})();
