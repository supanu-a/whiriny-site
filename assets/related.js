/* 위스키 인문학 · 공용 연관 추천 (assets/related.js)
 *
 * - 각 페이지: <body data-story-id="..."> 와 <div class="topics" data-related-list>
 * - 같은 폴더의 stories.json 을 읽어, 자기 자신을 제외하고
 *   related 에 있거나 tags 가 1개 이상 겹치는 글만 후보로 삼는다.
 *   점수 = related 포함(어느 쪽에 적혀 있어도) +3점, 겹치는 태그 1개당 +1점
 * - 점수 상위 풀(최대 6개) 안에서 무작위로 섞어 최대 3개를 보여준다.
 *   후보가 3개보다 적으면 있는 만큼만 보여준다(무관한 글로 채우지 않음).
 * - stories.json 을 못 읽거나 연관 글이 없으면 HTML 에 적어 둔 기본 링크를 그대로 둔다.
 * - 클릭 시 next_topic_click 이벤트(topic, from_ep, to_ep, utm_source)를 남기고,
 *   지금 주소의 utm_source 를 목적지 링크에도 붙인다.
 */
(function () {
  'use strict';

  var MAX_SHOW = 3;
  var POOL_MAX = 6;

  var script = document.currentScript;
  var body = document.body;
  var storyId = body && body.getAttribute('data-story-id');
  var list = document.querySelector('[data-related-list]');
  if (!script || !storyId || !list) return;

  var dataUrl = new URL('stories.json', script.src).href;
  var siteRoot = new URL('../', script.src).href;

  // utm_source: 지금 주소 → 없으면 이번 방문 동안 기억해 둔 값
  var utmSource = null;
  try {
    var params = new URLSearchParams(location.search);
    utmSource = params.get('utm_source');
    if (utmSource) sessionStorage.setItem('whi_src', utmSource);
    utmSource = utmSource || sessionStorage.getItem('whi_src');
  } catch (e) {}

  function scoreOf(me, other) {
    if (!other || !other.id || other.id === me.id) return 0;
    var score = 0;
    // related 는 어느 쪽에 적혀 있어도 연결된 것으로 본다(직접 고른 연관 글).
    var linked = (Array.isArray(me.related) && me.related.indexOf(other.id) !== -1) ||
                 (Array.isArray(other.related) && other.related.indexOf(me.id) !== -1);
    if (linked) score += 3;
    var tagsA = Array.isArray(me.tags) ? me.tags : [];
    var tagsB = Array.isArray(other.tags) ? other.tags : [];
    for (var i = 0; i < tagsA.length; i++) {
      if (tagsB.indexOf(tagsA[i]) !== -1) score += 1;
    }
    return score;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickRelated(stories, me) {
    var candidates = [];
    for (var i = 0; i < stories.length; i++) {
      var s = stories[i];
      var score = scoreOf(me, s);
      if (score >= 1) candidates.push({ story: s, score: score });
    }
    if (!candidates.length) return [];
    // 점수 높은 순 → 같은 점수끼리는 무작위
    candidates = shuffle(candidates).sort(function (a, b) { return b.score - a.score; });
    // 관련도 상위 풀(최대 6개)에서 다시 섞어 최대 3개
    var pool = candidates.slice(0, Math.min(POOL_MAX, candidates.length));
    return shuffle(pool).slice(0, MAX_SHOW).map(function (c) { return c.story; });
  }

  function hrefFor(story) {
    var url = new URL(story.path, siteRoot);
    if (utmSource) url.searchParams.set('utm_source', utmSource);
    return url.href;
  }

  function trackClick(story) {
    var data = {
      topic: story.title || '',
      from_ep: storyId,
      to_ep: story.id || '',
      utm_source: utmSource || ''
    };
    if (typeof window.whiTrack === 'function') {
      window.whiTrack('next_topic_click', data);
    } else if (typeof window.gtag === 'function') {
      window.gtag('event', 'next_topic_click', data);
    }
  }

  // 기본 링크·동적 링크 모두 한 곳에서 클릭 측정 (위임)
  list.addEventListener('click', function (ev) {
    var node = ev.target;
    var anchor = null;
    while (node && node !== list) {
      if (node.tagName === 'A' && node.className.indexOf('topic') !== -1) { anchor = node; break; }
      node = node.parentNode;
    }
    if (!anchor) return;
    var id = anchor.getAttribute('data-story-id') || '';
    var title = anchor.getAttribute('data-topic') || anchor.textContent.trim();
    trackClick({ id: id, title: title });
  });

  function render(items) {
    list.innerHTML = '';
    items.forEach(function (story) {
      var a = document.createElement('a');
      a.className = 'topic';
      a.href = hrefFor(story);
      a.setAttribute('data-story-id', story.id);
      a.setAttribute('data-topic', story.title);
      a.appendChild(document.createTextNode(story.title));
      if (story.subtitle) {
        var small = document.createElement('small');
        small.textContent = story.subtitle;
        a.appendChild(small);
      }
      list.appendChild(a);
    });
  }

  fetch(dataUrl, { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('stories.json ' + res.status);
      return res.json();
    })
    .then(function (data) {
      var stories = (data && Array.isArray(data.stories)) ? data.stories : [];
      var me = null;
      for (var i = 0; i < stories.length; i++) {
        if (stories[i].id === storyId) { me = stories[i]; break; }
      }
      if (!me) return;                 // 목록에 내 글이 없으면 기본 링크 유지
      var picked = pickRelated(stories, me);
      if (!picked.length) return;      // 연관 글이 없으면 기본 링크 유지(무관한 글로 채우지 않음)
      render(picked);
    })
    .catch(function () { /* 오프라인/실패 시 HTML 의 기본 링크 유지 */ });
})();
