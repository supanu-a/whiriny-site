/* Whisky Humanities · top-right hamburger story list (assets/toc-en.js)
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
  var dataUrl = new URL('stories-en.json', script.src).href;
  var currentId = (document.body && document.body.getAttribute('data-story-id')) || '';
  var isHome = (currentId === 'index' || currentId === '');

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
    /* 글꼴 합성(faux-bold) 방지 + 매끄러운 렌더링 — 모든 페이지 공용 (굵기 합성만 막고 기울임 합성은 유지) */
    'html{font-synthesis:style; -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale; text-rendering:optimizeLegibility}',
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
    '.whi-toc-filters{flex:none; display:flex; flex-wrap:wrap; gap:6px; padding:10px 14px; background:var(--paper2,#f8f2e4); border-bottom:2px solid var(--ink,#141210)}',
    '.whi-toc-filters[hidden]{display:none}',
    '.whi-toc-chip{display:inline-flex; align-items:center; gap:4px; margin:0; padding:5px 9px 4px; background:var(--white,#fffdf8); color:var(--ink,#141210); border:2px solid var(--ink,#141210); border-radius:0; box-shadow:2px 2px 0 var(--ink,#141210); font:700 12.5px/1.25 "Noto Sans KR",sans-serif; letter-spacing:-.01em; white-space:nowrap; cursor:pointer; -webkit-appearance:none; appearance:none; -webkit-tap-highlight-color:transparent; font-synthesis:none}',
    '.whi-toc-chip:hover,.whi-toc-chip:focus-visible{box-shadow:2px 2px 0 var(--red,#d42a1f); outline:none}',
    '.whi-toc-chip:active{transform:translate(1px,1px); box-shadow:1px 1px 0 var(--ink,#141210)}',
    '.whi-toc-chip[aria-pressed="true"]{background:var(--ink,#141210); color:var(--paper,#f3ecdd); box-shadow:2px 2px 0 var(--red,#d42a1f)}',
    '.whi-fchip-n{font-size:11px; font-weight:700; opacity:.72; font-variant-numeric:tabular-nums}',
    '.whi-toc-row[hidden]{display:none}',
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
    '@media (prefers-reduced-motion:reduce){.whi-toc-btn,.whi-toc-overlay,.whi-toc-drawer{transition:none}}',
    /* ===== 데스크톱(>=1024px): 넓은 매거진 레이아웃 + 본문 오른쪽 옆 목차 레일 =====
       모바일(<1024px)은 위의 기존 규칙 그대로 — 아래 규칙은 모두 1024px 이상에서만 적용된다. */
    '@media (min-width:1024px){',
      /* 개별 편: 넓은 2단 매거진. 본문 컬럼(1fr) + 오른쪽 sticky 목차 레일 */
      'html.whi-rail-on .page{max-width:1104px; padding-left:24px; padding-right:24px; display:grid; grid-template-columns:minmax(0,1fr) clamp(232px, 22vw, 256px); column-gap:clamp(28px, 3.1vw, 40px); align-items:start}',
      'html.whi-rail-on .page > .masthead{grid-column:1 / -1; grid-row:1}',
      'html.whi-rail-on .page > main{grid-column:1; grid-row:2; min-width:0}',
      'html.whi-rail-on .page > .whi-rail{grid-column:2; grid-row:2; align-self:start}',
      'html.whi-rail-on .page > .ai-disclosure{grid-column:1 / -1; grid-row:3}',
      'html.whi-rail-on .page > footer{grid-column:1 / -1; grid-row:4}',
      'html.whi-rail-on .page .chapter, html.whi-rail-on .page .terms, html.whi-rail-on .page .sources, html.whi-rail-on .page .next{scroll-margin-top:24px}',
      /* ☰ 버튼: 뷰포트 가장자리가 아니라 글/컨테이너의 오른쪽 끝에 맞춘다 */
      'html.whi-article .whi-toc-btn{right:calc(max(0px, (100vw - 1104px) / 2) + 24px)}',
      'html.whi-home .whi-toc-btn{right:calc(max(0px, (100vw - 1200px) / 2) + 24px)}',
      'html.whi-toc-ready .masthead{padding-right:68px}',
    '}',
    /* 1024~1199px: 본문 컬럼이 720px 아래로 좁아지는 구간 — 큰 제목이 세 줄로 터지지 않게만 살짝 줄인다 */
    '@media (min-width:1024px) and (max-width:1199px){',
      'html.whi-rail-on .hero h1{font-size:clamp(36px, 4.3vw, 52px)}',
    '}',
    /* 목차 레일: 모바일에서는 숨기고 데스크톱에서만 표시 */
    '.whi-rail{display:none}',
    '@media (min-width:1024px){',
      'html.whi-rail-on .whi-rail{display:block; position:sticky; top:92px; max-height:calc(100vh - 116px); overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; scrollbar-width:thin; padding:0 2px 6px}',
      '.whi-rail-in{border-top:3px solid var(--ink,#141210); padding-top:11px}',
      '.whi-rail-kicker{margin:0 0 9px; font:700 11px/1 "Noto Sans KR",sans-serif; letter-spacing:.2em; color:var(--red,#d42a1f)}',
      '.whi-rail-list{list-style:none; margin:0; padding:0; display:grid; gap:1px}',
      '.whi-rail-item{margin:0}',
      '.whi-rail-link{display:grid; grid-template-columns:26px minmax(0,1fr); gap:7px; align-items:baseline; padding:7px 7px 7px 6px; border-left:2px solid transparent; color:var(--ink,#141210); text-decoration:none; -webkit-tap-highlight-color:transparent}',
      '.whi-rail-link:hover{color:var(--red,#d42a1f)}',
      '.whi-rail-link:focus-visible{outline:2px solid var(--red,#d42a1f); outline-offset:1px}',
      '.whi-rail-link.is-active{border-left-color:var(--red,#d42a1f); background:rgba(212,42,31,.08)}',
      '.whi-rail-link.is-active .whi-rail-n{color:var(--red,#d42a1f)}',
      '.whi-rail-n{font-family:"Cormorant Garamond",Georgia,serif; font-style:italic; font-weight:600; font-size:17px; line-height:1.1; color:var(--soft,#575046)}',
      '.whi-rail-t{display:block; font-family:"Noto Serif KR",serif; font-weight:800; font-size:13.5px; line-height:1.42; letter-spacing:-.01em; word-break:keep-all}',
      '.whi-rail-s{display:block; margin-top:1px; font-family:"Noto Sans KR",sans-serif; font-weight:500; font-size:11.5px; line-height:1.45; color:var(--soft,#575046); word-break:keep-all}',
      '.whi-rail-sub{margin-top:8px; padding-top:7px; border-top:1px solid rgba(20,18,16,.18)}',
      '.whi-rail-sublink{font-family:"Noto Sans KR",sans-serif; font-weight:700; font-size:12.5px; line-height:1.4; padding-top:5px; padding-bottom:5px; grid-template-columns:46px minmax(0,1fr)}',
      '.whi-rail-sublink .whi-rail-n{font-family:"Noto Sans KR",sans-serif; font-style:normal; font-weight:800; font-size:9.5px; letter-spacing:.02em; white-space:nowrap}',
      '.whi-rail-actions{display:grid; gap:6px; margin-top:12px}',
      '.whi-rail-all{display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; margin:0; padding:10px 11px; background:var(--paper2,#f8f2e4); color:var(--ink,#141210); border:2px solid var(--ink,#141210); box-shadow:3px 3px 0 var(--ink,#141210); font:800 13px/1.3 "Noto Sans KR",sans-serif; text-align:left; cursor:pointer; -webkit-appearance:none; appearance:none}',
      '.whi-rail-all:hover,.whi-rail-all:focus-visible{box-shadow:3px 3px 0 var(--red,#d42a1f); outline:none}',
      '.whi-rail-all:active{transform:translate(2px,2px); box-shadow:1px 1px 0 var(--ink,#141210)}',
      '.whi-rail-top{display:inline-block; padding:5px 2px; font:700 12px/1.4 "Noto Sans KR",sans-serif; color:var(--soft,#575046); text-decoration:none}',
      '.whi-rail-top:hover{color:var(--red,#d42a1f)}',
    '}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'whi-toc-style';
  style.textContent = CSS;
  document.head.appendChild(style);
  document.documentElement.classList.add('whi-toc-ready');
  document.documentElement.classList.add(isHome ? 'whi-home' : 'whi-article');

  // 햄버거 버튼
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'whi-toc-btn';
  btn.className = 'whi-toc-btn';
  btn.setAttribute('aria-label', 'Open all stories');
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'whi-toc-drawer');
  btn.title = 'All stories';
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
        '<p class="whi-toc-kicker">Whisky Humanities · @whi_riny</p>' +
        '<h2 class="whi-toc-title" id="whi-toc-title">All stories <span class="whi-toc-count" data-toc-count></span></h2>' +
      '</div>' +
      '<button type="button" class="whi-toc-close" aria-label="Close"><span aria-hidden="true">×</span></button>' +
    '</div>' +
    '<div class="whi-toc-filters" id="whi-toc-filters" role="group" aria-label="Filter by language" hidden></div>' +
    '<nav class="whi-toc-nav" aria-label="All stories">' +
      '<ol class="whi-toc-list" id="whi-toc-list"></ol>' +
      '<p class="whi-toc-msg" data-toc-msg role="status" aria-live="polite">Loading stories…</p>' +
    '</nav>' +
    '<p class="whi-toc-foot">English editions and Korean-only stories in one list.</p>';

  document.body.appendChild(btn);
  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  var listEl = drawer.querySelector('#whi-toc-list');
  var msgEl = drawer.querySelector('[data-toc-msg]');
  var countEl = drawer.querySelector('[data-toc-count]');
  var closeBtn = drawer.querySelector('.whi-toc-close');
  var navEl = drawer.querySelector('.whi-toc-nav');
  var filtersEl = drawer.querySelector('#whi-toc-filters');
  var tocActiveGroup = '';
  var tocOrder = ['In English', 'Korean only for now'];

  function makeLink(opts) {
    var li = document.createElement('li');
    li.className = 'whi-toc-row';
    li.setAttribute('data-group', opts.group || '');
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
      now.textContent = 'You are here';
      body.appendChild(now);
    }
    a.appendChild(num);
    a.appendChild(body);
    li.appendChild(a);
    return li;
  }

  function render(stories, groups) {
    listEl.innerHTML = '';
    var isHome = (currentId === 'index' || currentId === '');
    listEl.appendChild(makeLink({
      href: hrefFor(''),
      id: 'index',
      className: 'whi-toc-home',
      num: 'EN',
      title: 'Home · English editions',
      subtitle: '3 in English, ' + stories.length + ' stories in all',
      current: isHome,
      group: ''
    }));
    stories.forEach(function (story, i) {
      listEl.appendChild(makeLink({
        href: hrefFor(story.path),
        id: story.id,
        num: pad2(i + 1),
        title: story.title || '',
        subtitle: story.subtitle || '',
        current: story.id === currentId,
        group: story.group || ''
      }));
    });
    countEl.textContent = stories.length + ' stories';
    if (railCountEl) railCountEl.textContent = String(stories.length);
    msgEl.hidden = true;
    buildTocFilters(stories, groups);
    applyTocFilter();
  }

  // 드로어 상단 주제 필터 칩 (홈 카테고리와 같은 묶음·같은 이름)
  function buildTocFilters(stories, groups) {
    if (!filtersEl) return;
    if (Array.isArray(groups) && groups.length) tocOrder = groups.slice();
    var counts = {}, order = tocOrder.slice();
    stories.forEach(function (s) {
      var g = s.group || '';
      if (!g) return;
      counts[g] = (counts[g] || 0) + 1;
      if (order.indexOf(g) === -1) order.push(g);
    });
    var defs = [{ g: '', label: 'All', n: stories.length }];
    order.forEach(function (g) { if (counts[g]) defs.push({ g: g, label: g, n: counts[g] }); });
    filtersEl.innerHTML = '';
    defs.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'whi-toc-chip';
      b.setAttribute('data-toc-filter', d.g);
      b.setAttribute('aria-pressed', d.g === tocActiveGroup ? 'true' : 'false');
      b.appendChild(document.createTextNode(d.label + ' '));
      var n = document.createElement('span');
      n.className = 'whi-fchip-n';
      n.textContent = '(' + d.n + ')';
      b.appendChild(n);
      filtersEl.appendChild(b);
    });
    filtersEl.hidden = defs.length < 2;
  }

  function applyTocFilter() {
    if (!filtersEl) return;
    var rows = listEl.querySelectorAll('.whi-toc-row');
    for (var i = 0; i < rows.length; i++) {
      var g = rows[i].getAttribute('data-group') || '';
      var show = (!tocActiveGroup) || (g === tocActiveGroup);
      if (show) rows[i].removeAttribute('hidden'); else rows[i].setAttribute('hidden', '');
    }
    var chips = filtersEl.querySelectorAll('.whi-toc-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].setAttribute('aria-pressed', (chips[j].getAttribute('data-toc-filter') || '') === tocActiveGroup ? 'true' : 'false');
    }
  }

  function showError() {
    listEl.innerHTML = '';
    if (filtersEl) filtersEl.hidden = true;
    listEl.appendChild(makeLink({
      href: hrefFor(''),
      id: 'index',
      className: 'whi-toc-home',
      num: 'EN',
      title: 'Home · English editions',
      subtitle: 'All stories',
      current: currentId === 'index' || currentId === ''
    }));
    msgEl.textContent = 'Could not load the list. Try again in a moment or use the home page.';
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

  // 드로어 필터 칩: 고른 주제의 편만 목록에 남긴다 (다시 누르면 전체)
  if (filtersEl) filtersEl.addEventListener('click', function (ev) {
    var node = ev.target;
    while (node && node !== filtersEl && !(node.className && (' ' + node.className + ' ').indexOf(' whi-toc-chip ') !== -1)) node = node.parentNode;
    if (!node || node === filtersEl) return;
    var g = node.getAttribute('data-toc-filter') || '';
    tocActiveGroup = (g === tocActiveGroup) ? '' : g;
    applyTocFilter();
    if (navEl) navEl.scrollTop = 0;
  });

  // ---- 데스크톱(>=1024px) 목차 레일: 이 글의 챕터 + 핵심 용어/참고 자료/이어 읽기 ----
  var railEl = null;
  var railCountEl = null;
  var railLinks = [];
  var railSpyTick = false;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function updateRailSpy() {
    railSpyTick = false;
    if (!railLinks.length) return;
    var y = (window.scrollY || 0) + 150;
    var activeId = null;
    for (var i = 0; i < railLinks.length; i++) {
      var id = railLinks[i].getAttribute('data-rail-target');
      var t = id ? document.getElementById(id) : null;
      if (!t) continue;
      if (t.getBoundingClientRect().top + (window.scrollY || 0) <= y) activeId = id;
    }
    if (!activeId) activeId = railLinks[0].getAttribute('data-rail-target');
    var doc = document.documentElement;
    if ((window.scrollY || 0) + window.innerHeight >= doc.scrollHeight - 4) {
      activeId = railLinks[railLinks.length - 1].getAttribute('data-rail-target');
    }
    railLinks.forEach(function (a) {
      var on = a.getAttribute('data-rail-target') === activeId;
      if (on) { a.classList.add('is-active'); a.setAttribute('aria-current', 'true'); }
      else { a.classList.remove('is-active'); a.removeAttribute('aria-current'); }
    });
  }

  function buildRail() {
    if (isHome) return;
    var pageEl = document.querySelector('.page');
    if (!pageEl) return;
    var chapters = Array.prototype.slice.call(document.querySelectorAll('article.story section.chapter'));
    var items = [];
    chapters.forEach(function (ch, i) {
      if (!ch.id) ch.id = 'whi-ch-' + (i + 1);
      var labEl = ch.querySelector('.section-label');
      var num = '', label = '';
      if (labEl) {
        var numEl = labEl.querySelector('span');
        num = numEl ? numEl.textContent.trim() : '';
        var clone = labEl.cloneNode(true);
        var sp = clone.querySelector('span');
        if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
        label = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      }
      if (!num) num = pad2(i + 1);
      var h2 = ch.querySelector('h2');
      var sub = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
      items.push({ id: ch.id, n: num, t: label || sub, s: label ? sub : '' });
    });
    var subs = [];
    [
      { sel: '.terms', n: 'Terms', t: 'Key terms' },
      { sel: '.sources', n: 'Sources', t: 'Sources' },
      { sel: '.next', n: 'Next', t: 'Read next' }
    ].forEach(function (sec) {
      var el = document.querySelector(sec.sel);
      if (!el) return;
      if (!el.id) el.id = 'whi-sec-' + sec.sel.charAt(1);
      subs.push({ id: el.id, n: sec.n, t: sec.t });
    });
    if (!items.length && !subs.length) return;

    var html = '<div class="whi-rail-in"><p class="whi-rail-kicker">In this story</p>';
    if (items.length) {
      html += '<ol class="whi-rail-list">';
      items.forEach(function (it) {
        html += '<li class="whi-rail-item"><a class="whi-rail-link" href="#' + it.id + '" data-rail-target="' + it.id + '">' +
          '<span class="whi-rail-n" aria-hidden="true">' + esc(it.n) + '</span><span class="whi-rail-t">' + esc(it.t) +
          (it.s ? '<span class="whi-rail-s">' + esc(it.s) + '</span>' : '') + '</span></a></li>';
      });
      html += '</ol>';
    }
    if (subs.length) {
      html += '<ul class="whi-rail-list whi-rail-sub">';
      subs.forEach(function (it) {
        html += '<li class="whi-rail-item"><a class="whi-rail-link whi-rail-sublink" href="#' + it.id + '" data-rail-target="' + it.id + '">' +
          '<span class="whi-rail-n" aria-hidden="true">' + esc(it.n) + '</span><span>' + esc(it.t) + '</span></a></li>';
      });
      html += '</ul>';
    }
    html += '<div class="whi-rail-actions">' +
      '<button type="button" class="whi-rail-all" data-rail-open><span>All <span data-rail-count></span> stories</span><span aria-hidden="true">☰</span></button>' +
      '<a class="whi-rail-top" href="#" data-rail-top>↑ Back to top</a>' +
      '</div></div>';

    railEl = document.createElement('aside');
    railEl.className = 'whi-rail';
    railEl.id = 'whi-rail';
    railEl.setAttribute('aria-label', 'In this story');
    railEl.innerHTML = html;

    var anchor = pageEl.querySelector('.ai-disclosure') || pageEl.querySelector('footer');
    if (anchor && anchor.parentNode === pageEl) pageEl.insertBefore(railEl, anchor); else pageEl.appendChild(railEl);

    railCountEl = railEl.querySelector('[data-rail-count]');
    railLinks = Array.prototype.slice.call(railEl.querySelectorAll('[data-rail-target]'));

    railEl.querySelector('[data-rail-open]').addEventListener('click', function () { open(); });
    railEl.querySelector('[data-rail-top]').addEventListener('click', function (ev) {
      ev.preventDefault();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });

    document.documentElement.classList.add('whi-rail-on');
    updateRailSpy();
    window.addEventListener('scroll', function () {
      if (railSpyTick) return;
      railSpyTick = true;
      window.requestAnimationFrame(updateRailSpy);
    }, { passive: true });
    window.addEventListener('resize', function () { updateRailSpy(); }, { passive: true });
  }

  buildRail();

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
        render(stories, data && data.groups);
        if (isOpen) scrollCurrentIntoView();
      })
      .catch(function () { showError(); });
  } else {
    showError();
  }
})();
