/* 통인익스프레스 가맹팀 안내 페이지 */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 첫 화면 등장: 제목·설명·버튼이 차례로 */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.add('is-loaded'); });
  });

  /* 스크립트보다 먼저 결과가 난 이미지 처리 */
  document.querySelectorAll('.media-frame > img, .bleed-media img, .split-full-media img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) img.classList.add('is-missing');
  });
  var heroImg = document.querySelector('#hero-bg img');
  if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
    document.getElementById('hero').classList.add('hero--media');
  }
  var logo = document.querySelector('.brand-logo');
  if (logo && logo.complete && logo.naturalWidth > 0) logo.parentNode.classList.add('has-logo');

  /* ---------- 첫 화면 빛 기둥 (lightpillar.js) ----------
     밝은 배경이라 lightMode + multiply 합성으로 로고 주황빛이 은은하게 스며들게 함.
     휴대폰은 화질을 낮춰 가볍게. 지원하지 않는 기기에서는 기존 주황빛 배경 그대로. */
  var pillarHost = document.getElementById('hero-pillar');
  if (pillarHost && window.LightPillar) {
    var small = window.matchMedia('(max-width: 640px)').matches;
    var pillar = window.LightPillar(pillarHost, {
      topColor: '#E4501A',
      bottomColor: '#FFB27A',
      intensity: 0.85,
      rotationSpeed: 0.3,
      glowAmount: 0.002,
      bloom: 0.5,
      pillarWidth: 3.0,
      pillarHeight: 0.4,
      pillarRotation: 25,
      noiseIntensity: 0.35,
      fade: 0.35,
      lightMode: true,
      mixBlendMode: 'multiply',
      quality: small ? 'low' : 'medium'
    });
    if (pillar) document.getElementById('hero').classList.add('hero--pillar');
  }

  /* ---------- 맨 아래 큰 글자 글리치 (glitchtext.js) ----------
     읽어야 하는 글이 아닌 장식 글자에만 적용. 평소엔 가만히, 마우스를 올리면(휴대폰은 누르면) 잠깐 깨짐 */
  var footerBig = document.querySelector('.footer-big');
  if (footerBig && window.GlitchText) {
    var canHover = window.matchMedia('(hover: hover)').matches;
    window.GlitchText(footerBig, {
      mode: 'slices',
      trigger: canHover ? 'hover' : 'click',
      shadowColors: ['#FF7A3D', '#FFD3BE'],
      offset: 10,
      intensity: 0.5,
      speed: 0.5,
      burstDuration: 0.8
    });
  }

  /* ---------- '개인정보 수집·이용 안내' 링크를 누르면 접힌 안내를 펼쳐서 보여줌 ---------- */
  var privacyBox = document.getElementById('privacy-box');
  if (privacyBox) {
    var openPrivacy = function () { privacyBox.open = true; };
    document.querySelectorAll('a[href="#privacy"]').forEach(function (a) { a.addEventListener('click', openPrivacy); });
    if (location.hash === '#privacy') openPrivacy();
  }

  /* ---------- 신규 가맹 접수 폼: 구글폼으로 보낸 뒤 안내 문구 보여주고 칸 비우기 ---------- */
  var applyForm = document.getElementById('apply-form');
  if (applyForm) {
    applyForm.addEventListener('submit', function () {
      /* 브라우저가 필수 칸·전화번호 형식을 먼저 확인한 뒤에만 여기로 옴 */
      var done = document.getElementById('apply-done');
      setTimeout(function () {
        applyForm.reset();
        if (done) done.hidden = false;
      }, 400);
    });
  }

  /* ---------- 휴대폰 메뉴 열기/닫기 ---------- */
  var menuBtn = document.querySelector('.menu-toggle');
  var siteNav = document.getElementById('site-nav');
  if (menuBtn && siteNav) {
    var setMenu = function (open) {
      root.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    siteNav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
    document.addEventListener('click', function (e) {
      if (root.classList.contains('menu-open') && !siteNav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (mq) { if (mq.matches) setMenu(false); });
  }

  /* 상단 메뉴: 스크롤하면 유리 배경 */
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 작업 사진 크게 보기 ---------- */
  var box = document.getElementById('lightbox');
  if (box) {
    var lbImg = box.querySelector('.lb-img');
    var lbCap = box.querySelector('.lb-caption');
    var current = 0;
    var lastFocus = null;
    function items() { return Array.prototype.slice.call(document.querySelectorAll('.g-item')); }
    function show(i) {
      var list = items();
      if (!list.length) return;
      current = (i + list.length) % list.length;
      var it = list[current];
      lbImg.src = it.getAttribute('data-full');
      lbImg.alt = it.getAttribute('data-caption') || '';
      lbCap.textContent = it.getAttribute('data-caption') || '';
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      box.hidden = false;
      document.body.style.overflow = 'hidden';
      box.querySelector('.lb-close').focus();
    }
    function close() {
      box.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    items().forEach(function (btn, i) {
      btn.addEventListener('click', function () { open(items().indexOf(btn)); });
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
    box.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    /* 휴대폰: 좌우로 밀어서 넘기기 */
    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------- 스크롤하면 사진이 천천히 다르게 움직임 (휴대폰·움직임 줄이기에서는 끔) ---------- */
  var layers = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var wide = window.matchMedia('(min-width: 641px)');
  if (layers.length && !reduce) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      layers.forEach(function (el) {
        if (!wide.matches) { el.style.transform = ''; return; }
        var box = el.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) return; /* 화면 밖은 계산 안 함 */
        var progress = (box.top + box.height / 2 - vh / 2) / (vh + box.height); /* 약 -0.5 ~ 0.5 */
        var shift = Math.max(-1, Math.min(1, progress * 2)) * box.height * 0.08;
        el.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
      });
    };
    var onMove = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
  }

  /* ---------- 스크롤 등장 ---------- */
  var reveals = document.querySelectorAll('.reveal');
  var bleeds = document.querySelectorAll('.bleed');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    bleeds.forEach(function (el) { el.classList.add('is-in-view'); });
    return;
  }
  /* 같은 묶음 안에서는 0.08초 간격 */
  reveals.forEach(function (el) {
    var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
    el.style.transitionDelay = Math.min(siblings.indexOf(el), 6) * 0.08 + 's';
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      if (el.classList.contains('bleed')) {
        el.classList.add('is-in-view');
      } else {
        el.classList.add('is-in');
        /* 등장이 끝나면 지연 시간을 지워서 마우스 올림 효과가 바로 반응하게 */
        setTimeout(function () { el.style.transitionDelay = ''; }, 1300);
      }
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  reveals.forEach(function (el) { io.observe(el); });
  bleeds.forEach(function (el) { io.observe(el); });
})();
