/* 위스키 인문학 · 우상단 햄버거 전체 목차 (assets/toc.js)
 *
 * - 루트(index.html)와 모든 개별 편 페이지에서 <script src=".../assets/toc.js" defer></script> 한 줄로 쓴다.
 * - 오른쪽 위 햄버거 버튼(44×44px)을 누르면 오른쪽에서 드로어가 열리고,
 *   assets/stories.json 의 전체 편(번호·제목·한 줄 부제)을 번호순으로 보여 준다.
 *   새 편이 stories.json 배열 끝에 추가되면 번호와 함께 자동으로 붙는다.
 * - 지금 보고 있는 편(<body data-story-id="...">)은 빨간 테두리와 번호 배지로 강조한다.
 * - 닫기: × 버튼, Esc, 어두운 배경(오버레이) 클릭. 열려 있는 동안 배경 스크롤을 잠근다.
 * - 링크에는 지금 주소의 utm_* 를 그대로 붙이고(없으면 sessionStorage 'whi_src'의 utm_source),
 *   스타일은 이 스크립트가 <style> 한 장으로 직접 넣어 HTML/CSS 수정을 한 줄로 줄인다.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  if (!script) return;
  if (document.getElementById('whi-toc-btn')) return;

  var siteRoot = new URL('../', script.src).href;
  var dataUrl = new URL('stories.json', script.src).href;
  var currentId = (document.body && document.body.getAttribute('data-story-id')) || '';

  // utm_*: 지금 주소 → 없으면 이번 방문 동안 기억해 둔 utm_source (related.js·루트와 같은 규칙)
  var utmParams = {};
  try {
    new URLSearchParams(location.search).forEach(function (v, k) {
      if (/^utm_/i.test(k)) utmParams[k] = v;
    });
    if (!utmParams.utm_source) {
      var remembered = sessionStorage.getItem('whi_src');
      if (remembered) utmParams.utm_source = remembered;
    }
  } catch (e) {}

  function hrefFor(path) {
    var url = new URL(path, siteRoot);
    Object.keys(utmParams).forEach(function (k) { url.searchParams.set(k, utmParams[k]); });
    return url.href;
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  var CSS = [
    /* 햄버거 버튼 (44×44px) — 버튼 정중앙(top + 22px)을 .masthead 위/아래 선의 한가운데에 맞춘다.
       · 개별 편: .masthead 18px~82.84px(높이 64.84px, 중심 50.42px) → top = 50.42 − 22 = 28.42px
       · 홈(검은 상단 띠): .masthead 16px~67.25px(높이 51.25px, 중심 41.625px) → top = 41.625 − 22 = 19.63px */
    '.whi-toc-btn{position:fixed; top:calc(28.42px + env(safe-area-inset-top, 0px)); right:12px; z-index:8990; width:44px; height:44px; min-width:44px; min-height:44px; margin:0; padding:0; display:flex; align-items:center; justify-content:center; background:var(--paper2,#f8f2e4); color:var(--ink,#141210); border:2.5px solid var(--ink,#141210); border-radius:9px; box-shadow:3px 3px 0 var(--ink,#141210); cursor:pointer; -webkit-appearance:none; appearance:none; -webkit-tap-highlight-color:transparent; touch-action:manipulation; transition:box-shadow .12s ease, transform .18s ease, opacity .18s ease}',
    '.whi-toc-btn:hover,.whi-toc-btn:focus-visible{box-shadow:3px 3px 0 var(--red,#d42a1f); outline:none}',
    '.whi-toc-btn:focus-visible{outline:2px solid var(--red,#d42a1f); outline-offset:2px}',
    '.whi-toc-btn:active{transform:translate(2px,2px); box-shadow:1px 1px 0 var(--ink,#141210)}',
    /* 아래로 읽으며 내려갈 때는 본문을 가리지 않게 잠깐 숨고, 위로 올리거나 맨 위에서는 다시 보인다 */
    '.whi-toc-btn.is-hidden{transform:translateY(-130%); opacity:0; pointer-events:none}',
    '.whi-toc-bars{display:flex; flex-direction:column; justify-content:center; gap:4px; width:20px; height:16px; pointer-events:none}',
    '.whi-toc-bars i{display:block; width:100%; height:2.5px; background:currentColor; border-radius:2px}',
    /* 홈은 검은 상단 띠 높이가 달라(51.25px) 중심에 맞춘 top을 따로 둔다 */
    'body[data-story-id="index"] .whi-toc-btn{top:calc(19.63px + env(safe-area-inset-top, 0px))}',
    /* 버튼이 상단 띠(.masthead)와 겹치는 좁은 화면에서는 오른쪽 자리를 비워 둔다 */
    '@media (max-width:1180px){ html.whi-toc-ready .masthead{padding-right:62px} }',
    'html.whi-toc-lock, html.whi-toc-lock body{overflow:hidden}',
    /* 어두운 배경 */
    '.whi-toc-overlay{position:fixed; inset:0; z-index:9000; background:rgba(20,18,16,.56); opacity:0; visibility:hidden; transition:opacity .25s ease, visibility 0s linear .25s; -webkit-tap-highlight-color:transparent}',
    '.whi-toc-overlay.is-open{opacity:1; visibility:visible; transition:opacity .25s ease, visibility 0s}',
    /* 오른쪽 슬라이드 드로어 */
    '.whi-toc-drawer{position:fixed; top:0; right:0; bottom:0; z-index:9001; width:min(92vw, 400px); max-width:100%; display:flex; flex-direction:column; background:var(--paper,#f3ecdd); color:var(--ink,#141210); border-left:3px solid var(--ink,#141210); box-shadow:-10px 0 30px rgba(20,18,16,.32); transform:translateX(103%); visibility:hidden; transition:transform .28s cubic-bezier(.2,.72,.2,1), visibility 0s linear .28s; overflow:hidden; outline:none}',
    '.whi-toc-drawer.is-open{transform:translateX(0); visibility:visible; transition:transform .28s cubic-bezier(.2,.72,.2,1), visibility 0s}',
    '.whi-toc-head{flex:none; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:calc(13px + env(safe-area-inset-top, 0px)) 12px 12px 18px; background:var(--ink,#141210); color:var(--paper,#f3ecdd); border-bottom:3px solid var(--red,#d42a1f)}',
    '.whi-toc-kicker{margin:0 0 3px; font-family:"Noto Sans KR",sans-serif; font-size:11px; font-weight:700; line-height:1.4; letter-spacing:.14em; color:rgba(243,236,221,.72)}',
    '.whi-toc-title{margin:0; font-family:"Noto Serif KR","Noto Sans KR",sans-serif; font-weight:900; font-size:21px; line-height:1.25; letter-spacing:-.01em; color:var(--paper,#f3ecdd)}',
    '.whi-toc-count{display:inline-block; margin-left:4px; padding:2px 8px 1px; vertical-align:2px; font-family:"Noto Sans KR",sans-serif; font-size:11.5px; font-weight:800; line-height:1.5; letter-spacing:.02em; color:var(--white,#fffdf8); background:var(--red,#d42a1f); border-radius:999px; white-space:nowrap}',
    '.whi-toc-count:empty{display:none}',
    '.whi-toc-close{flex:none; width:44px; height:44px; min-width:44px; min-height:44px; margin:0; padding:0; display:flex; align-items:center; justify-content:center; background:transparent; color:var(--paper,#f3ecdd); border:2.5px solid rgba(243,236,221,.65); border-radius:9px; font:400 28px/1 "Noto Sans KR",sans-serif; cursor:pointer; -webkit-appearance:none; appearance:none; -webkit-tap-highlight-color:transparent}',
    '.whi-toc-close:hover,.whi-toc-close:focus-visible{background:var(--paper,#f3ecdd); color:var(--ink,#141210); border-color:var(--paper,#f3ecdd); outline:none}',
    '.whi-toc-close:focus-visible{outline:2px solid var(--red,#d42a1f); outline-offset:2px}',
    '.whi-toc-nav{flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; padding:0 0 8px}',
    '.whi-toc-list{list-style:none; margin:0; padding:12px 14px 0; display:grid; gap:8px}',
    '.whi-toc-row{margin:0; padding:0}',
    '.whi-toc-link{display:grid; grid-template-columns:32px minmax(0,1fr); gap:10px; align-items:start; padding:8px 11px 9px 8px; background:var(--paper2,#f8f2e4); color:var(--ink,#141210); border:2px solid rgba(20,18,16,.2); box-shadow:2px 2px 0 rgba(20,18,16,.12); text-decoration:none; -webkit-tap-highlight-color:rgba(212,42,31,.12); transition:border-color .12s ease, box-shadow .12s ease, transform .12s ease}',
    '.whi-toc-link:hover,.whi-toc-link:focus-visible{border-color:var(--ink,#141210); box-shadow:3px 3px 0 var(--red,#d42a1f); outline:none; transform:translate(-1px,-1px)}',
    '.whi-toc-link:active{transform:translate(1px,1px); box-shadow:1px 1px 0 var(--ink,#141210)}',
    '.whi-toc-link:visited{color:var(--ink,#141210)}',
    '.whi-toc-n{display:inline-flex; align-items:center; justify-content:center; min-width:32px; height:27px; padding:0 2px; background:var(--white,#fffdf8); border:1.5px solid rgba(20,18,16,.3); font-family:"Cormorant Garamond",Georgia,serif; font-style:italic; font-weight:600; font-size:19px; line-height:1; color:var(--soft,#4a443d); letter-spacing:.01em}',
    '.whi-toc-t{display:block; font-family:"Noto Sans KR",sans-serif; font-weight:800; font-size:14px; line-height:1.42; letter-spacing:-.01em; word-break:keep-all; overflow-wrap:anywhere}',
    '.whi-toc-s{display:block; margin-top:2px; font-family:"Noto Sans KR",sans-serif; font-weight:600; font-size:11.5px; line-height:1.4; color:var(--soft,#4a443d); white-space:nowrap; overflow:hidden; text-overflow:ellipsis}',
    '.whi-toc-now{display:block; margin-top:3px; font-family:"Noto Sans KR",sans-serif; font-size:10.5px; font-weight:800; line-height:1.4; letter-spacing:.06em; color:var(--red,#d42a1f)}',
    '.whi-toc-link.is-current{border-color:var(--red,#d42a1f); background:var(--cream,#efe3c8); box-shadow:3px 3px 0 var(--red,#d42a1f)}',
    '.whi-toc-link.is-current .whi-toc-n{background:var(--red,#d42a1f); border-color:var(--red,#d42a1f); color:var(--white,#fffdf8); font-weight:700}',
    '.whi-toc-home .whi-toc-n{font-family:"Noto Sans KR",sans-serif; font-style:normal; font-weight:800; font-size:11.5px; letter-spacing:.02em; color:var(--red,#d42a1f); border-color:var(--red,#d42a1f)}',
    '.whi-toc-home.is-current .whi-toc-n{color:var(--white,#fffdf8)}',
    '.whi-toc-msg{margin:0; padding:22px 18px; font-family:"Noto Sans KR",sans-serif; font-size:12.5px; font-weight:700; line-height:1.6; color:var(--soft,#4a443d); text-align:center}',
    '.whi-toc-msg[hidden]{display:none}',
    '.whi-toc-foot{flex:none; margin:0; padding:10px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top:1px dashed rgba(20,18,16,.28); font-family:"Noto Sans KR",sans-serif; font-size:11px; font-weight:600; line-height:1.5; color:var(--soft,#4a443d); text-align:center}',
    '@media (prefers-reduced-motion:reduce){.whi-toc-btn,.whi-toc-overlay,.whi-toc-drawer{transition:none}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'whi-toc-style';
  style.textContent = CSS;
  document.head.appendChild(style);
  document.documentElement.classList.add('whi-toc-ready');

  // 햄버거 버튼
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'whi-toc-btn';
  btn.className = 'whi-toc-btn';
  btn.setAttribute('aria-label', '전체 편 목차 열기');
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'whi-toc-drawer');
  btn.title = '전체 편 목차';
  btn.innerHTML = '<span class="whi-toc-bars" aria-hidden="true"><i></i><i></i><i></i></span>';

  // 어두운 배경
  var overlay = document.createElement('div');
  overlay.id = 'whi-toc-overlay';
  overlay.className = 'whi-toc-overlay';
  overlay.setAttribute('aria-hidden', 'true');

  // 슬라이드 드로어
  var drawer = document.createElement('aside');
  drawer.id = 'whi-toc-drawer';
  drawer.className = 'whi-toc-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'whi-toc-title');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.tabIndex = -1;
  drawer.innerHTML =
    '<div class="whi-toc-head">' +
      '<div class="whi-toc-headtext">' +
        '<p class="whi-toc-kicker">위스키 인문학 · @whi_riny</p>' +
        '<h2 class="whi-toc-title" id="whi-toc-title">전체 목차 <span class="whi-toc-count" data-toc-count></span></h2>' +
      '</div>' +
      '<button type="button" class="whi-toc-close" aria-label="목차 닫기"><span aria-hidden="true">×</span></button>' +
    '</div>' +
    '<nav class="whi-toc-nav" aria-label="전체 편 목차">' +
      '<ol class="whi-toc-list" id="whi-toc-list"></ol>' +
      '<p class="whi-toc-msg" data-toc-msg role="status" aria-live="polite">목차를 불러오는 중…</p>' +
    '</nav>' +
    '<p class="whi-toc-foot">새 편이 올라오면 이 목차에 자동으로 붙습니다.</p>';

  document.body.appendChild(btn);
  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  var listEl = drawer.querySelector('#whi-toc-list');
  var msgEl = drawer.querySelector('[data-toc-msg]');
  var countEl = drawer.querySelector('[data-toc-count]');
  var closeBtn = drawer.querySelector('.whi-toc-close');
  var navEl = drawer.querySelector('.whi-toc-nav');

  function makeLink(opts) {
    var li = document.createElement('li');
    li.className = 'whi-toc-row';
    var a = document.createElement('a');
    a.className = 'whi-toc-link' + (opts.className ? ' ' + opts.className : '');
    a.href = opts.href;
    a.setAttribute('data-story-id', opts.id || '');
    var num = document.createElement('span');
    num.className = 'whi-toc-n';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = opts.num;
    var body = document.createElement('span');
    body.className = 'whi-toc-body';
    var t = document.createElement('span');
    t.className = 'whi-toc-t';
    t.textContent = opts.title || '';
    var s = document.createElement('span');
    s.className = 'whi-toc-s';
    s.textContent = opts.subtitle || '';
    body.appendChild(t);
    body.appendChild(s);
    if (opts.current) {
      a.classList.add('is-current');
      a.setAttribute('aria-current', 'page');
      var now = document.createElement('span');
      now.className = 'whi-toc-now';
      now.textContent = '지금 보는 글';
      body.appendChild(now);
    }
    a.appendChild(num);
    a.appendChild(body);
    li.appendChild(a);
    return li;
  }

  function render(stories) {
    listEl.innerHTML = '';
    var isHome = (currentId === 'index' || currentId === '');
    listEl.appendChild(makeLink({
      href: hrefFor(''),
      id: 'index',
      className: 'whi-toc-home',
      num: '홈',
      title: '전체 목록 · 홈',
      subtitle: '최신 3편과 전체 ' + stories.length + '편 한눈에',
      current: isHome
    }));
    stories.forEach(function (story, i) {
      listEl.appendChild(makeLink({
        href: hrefFor(story.path),
        id: story.id,
        num: pad2(i + 1),
        title: story.title || '',
        subtitle: story.subtitle || '',
        current: story.id === currentId
      }));
    });
    countEl.textContent = '총 ' + stories.length + '편';
    msgEl.hidden = true;
  }

  function showError() {
    listEl.innerHTML = '';
    listEl.appendChild(makeLink({
      href: hrefFor(''),
      id: 'index',
      className: 'whi-toc-home',
      num: '홈',
      title: '전체 목록 · 홈',
      subtitle: '최신 3편과 전체 목차',
      current: currentId === 'index' || currentId === ''
    }));
    msgEl.textContent = '목차를 불러오지 못했어요. 잠시 후 다시 열거나 홈에서 확인해 주세요.';
    msgEl.hidden = false;
  }

  // ---- 열기/닫기 ----
  var isOpen = false;
  var padRightBefore = '';

  function focusables() {
    return Array.prototype.slice.call(drawer.querySelectorAll('button, a[href]'));
  }

  function scrollCurrentIntoView() {
    var cur = listEl.querySelector('.whi-toc-link[aria-current="page"]');
    if (!cur || cur.classList.contains('whi-toc-home')) return;
    var navRect = navEl.getBoundingClientRect();
    var curRect = cur.getBoundingClientRect();
    var target = navEl.scrollTop + (curRect.top - navRect.top) - Math.max(12, (navEl.clientHeight - curRect.height) / 2);
    navEl.scrollTop = Math.max(0, target);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    var sw = window.innerWidth - document.documentElement.clientWidth;
    padRightBefore = document.body.style.paddingRight;
    document.documentElement.classList.add('whi-toc-lock');
    if (sw > 0) document.body.style.paddingRight = sw + 'px';
    overlay.classList.add('is-open');
    drawer.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    drawer.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    scrollCurrentIntoView();
    try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
  }

  function close(refocus) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    drawer.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('whi-toc-lock');
    document.body.style.paddingRight = padRightBefore;
    if (refocus) {
      try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
    }
  }

  btn.addEventListener('click', function () {
    if (isOpen) close(true); else open();
  });
  closeBtn.addEventListener('click', function () { close(true); });
  overlay.addEventListener('click', function () { close(true); });

  // 아래로 스크롤할 때는 버튼을 잠시 숨겨 본문을 가리지 않는다 (위로 스크롤·맨 위에서 다시 표시)
  var lastY = window.scrollY || 0;
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || 0;
      var dy = y - lastY;
      lastY = y;
      if (isOpen) return;
      if (y < 140) btn.classList.remove('is-hidden');
      else if (dy > 6) btn.classList.add('is-hidden');
      else if (dy < -6) btn.classList.remove('is-hidden');
    });
  }, { passive: true });

  document.addEventListener('keydown', function (ev) {
    if (!isOpen) return;
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      ev.preventDefault();
      close(true);
      return;
    }
    if (ev.key === 'Tab') {
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], active = document.activeElement;
      if (ev.shiftKey) {
        if (active === first || !drawer.contains(active)) { ev.preventDefault(); last.focus(); }
      } else if (active === last || !drawer.contains(active)) {
        ev.preventDefault(); first.focus();
      }
    }
  });

  // 지금 보는 글 링크를 누르면 새로고침하지 않고 드로어만 닫는다.
  listEl.addEventListener('click', function (ev) {
    var node = ev.target;
    while (node && node !== listEl && node.tagName !== 'A') node = node.parentNode;
    if (!node || node.tagName !== 'A') return;
    if (node.getAttribute('aria-current') === 'page') {
      ev.preventDefault();
      close(true);
    }
  });

  // ---- 목록 불러오기 (assets/stories.json — 새 편 자동 반영) ----
  if (window.fetch) {
    fetch(dataUrl, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('stories.json ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var stories = (data && Array.isArray(data.stories))
          ? data.stories.filter(function (s) { return s && s.id && s.path; })
          : [];
        if (!stories.length) throw new Error('empty stories');
        render(stories);
        if (isOpen) scrollCurrentIntoView();
      })
      .catch(function () { showError(); });
  } else {
    showError();
  }
})();
