'use strict';
const SITE = 'https://supanu-a.github.io/whiriny-site/';
const $ = (id) => document.getElementById(id);

// 모든 DOM은 textContent로만 만든다 (데이터의 마크업은 실행되지 않음)
function el(tag, props, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(Boolean));
  return node;
}
const button = (text, onclick, props) => el('button', { type: 'button', textContent: text, onclick, ...props });
const link = (text, href, cls) => el('a', { textContent: text, href, className: cls, target: '_blank', rel: 'noopener noreferrer' });

let stories = [], shops = [], rules, rates;
const storyById = (id) => stories.find((s) => s.id === id);
const storyCard = (s) => el('a', { className: 'card', href: SITE + s.path, target: '_blank', rel: 'noopener noreferrer' },
  el('p', { className: 'kicker', textContent: s.eyebrow }), el('h3', { textContent: s.title }), el('p', { textContent: s.subtitle }));

function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { $('toast').hidden = true; }, 2500);
}

// ---------- 라우팅 ----------
function route() {
  const pages = [...document.querySelectorAll('.page')];
  const id = pages.some((p) => p.id === location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  pages.forEach((p) => { p.hidden = p.id !== id; });
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
}

// ---------- 취향 진단 ----------
const QUESTIONS = [
  ['flavor', '끌리는 맛은?', [['sweet', '달콤한 바닐라·캐러멜'], ['fruit', '말린 과일·초콜릿'], ['spice', '알싸한 향신료'], ['soft', '가볍고 부드러운 것']]],
  ['peat', '훈연(피트·스모키) 향은?', [['love', '좋아한다'], ['curious', '잘 모르겠다'], ['no', '싫다']]],
  ['drink', '주로 어떻게 마시나요?', [['neat', '니트(스트레이트)'], ['water', '물 몇 방울'], ['rocks', '얼음 넣어'], ['highball', '하이볼'], ['cocktail', '칵테일']]],
  ['budget', '한 병 예산대는?', [['low', '가볍게'], ['mid', '중간'], ['high', '특별한 한 병']]],
];
const STYLES = {
  peat: ['아일라 피트 스카치', '피트의 PPM은 보통 몰트 보리에서 잰 값이야. 잔 속 향의 세기와 똑같지는 않아.', 'peat'],
  sweet: ['버번', '버번은 켄터키가 아니어도 버번이야. 미국에서 만들고 속을 태운 새 오크통을 써야 해.', 'what-is-bourbon'],
  fruit: ['셰리 캐스크 숙성 위스키', '색이 진하다고 꼭 더 오래 숙성한 건 아니야. 어떤 통이었는지가 크게 좌우해.', 'sherry-vs-bourbon'],
  spice: ['라이 위스키', '미국 라이는 호밀 51% 이상이지만, 캐나다의 \'라이\'는 호밀이 필수가 아니야.', 'rye-whiskey'],
  soft: ['아이리시 위스키', '아이리시라고 전부 세 번 증류하는 건 아니야.', 'irish-whiskey'],
};
const DRINK_STORY = { neat: 'glencairn-vs-rocks-glass', water: 'how-to-add-water', rocks: 'ice-ball-vs-crushed', highball: 'highball-science', cocktail: 'old-fashioned-history' };
const BUDGET_STORY = { low: 'single-malt-vs-blended', mid: 'nas-vs-age', high: 'single-cask-vs-cask-strength' };
let answers = {}, step = 0;

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('결과를 복사했어요'); }
  catch { toast('복사하지 못했어요. 글자를 길게 눌러 복사해 주세요'); }
}

function renderQuiz() {
  const box = $('quiz');
  if (step < QUESTIONS.length) {
    const [key, title, options] = QUESTIONS[step];
    box.replaceChildren(
      el('p', { className: 'progress', textContent: `${step + 1} / ${QUESTIONS.length}` }),
      el('h2', { textContent: title }),
      el('div', { className: 'answers' }, ...options.map(([value, text]) => button(text, () => { answers[key] = value; step++; renderQuiz(); }))),
      el('div', { className: 'row' }, step > 0 && button('이전 질문', () => { step--; renderQuiz(); })));
    return;
  }
  const [name, line, id] = STYLES[answers.peat === 'love' ? 'peat' : answers.flavor];
  const picks = [id, DRINK_STORY[answers.drink], BUDGET_STORY[answers.budget]].map(storyById);
  const share = `내 위스키 취향: ${name}\n${line}\n` + picks.map((s) => `- ${s.title} ${SITE}${s.path}`).join('\n');
  box.replaceChildren(
    el('div', { className: 'card', id: 'quizResult' },
      el('p', { className: 'kicker', textContent: '당신에게 어울리는 스타일' }),
      el('h2', { textContent: name }),
      el('p', { textContent: '술자리에서 꺼드럭대기 좋은 멘트: ' + line }),
      el('div', { className: 'row' },
        button('결과 복사', () => copy(share), { className: 'primary' }),
        button('다시 하기', () => { answers = {}; step = 0; renderQuiz(); }))),
    el('h2', { textContent: '먼저 읽을 글' }),
    el('div', { className: 'cards', id: 'quizPicks' }, ...picks.map(storyCard)));
}

// ---------- 필터 칩 ----------
function chips(box, values, onPick) {
  box.replaceChildren(...['전체', ...values].map((value, i) => button(value, (e) => {
    box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget));
    onPick(value);
  }, { ariaPressed: String(i === 0) })));
}

// ---------- 글 37편 ----------
let storyGroup = '전체';
function renderStories() {
  const q = $('storyQuery').value.trim().toLowerCase();
  const found = stories.filter((s) => (storyGroup === '전체' || s.group === storyGroup) &&
    [s.title, s.subtitle, ...s.tags].join(' ').toLowerCase().includes(q));
  $('storyCount').textContent = found.length ? `${found.length}편` : '맞는 글이 없어요.';
  $('storyList').replaceChildren(...found.map(storyCard));
}

// ---------- 라벨 5칸 ----------
const SLOTS = [
  ['종류', 'SINGLE MALT SCOTCH', '한 증류소에서 맥아 보리로 만든 스카치예요. \'싱글\'은 통 하나가 아니라 증류소 하나라는 뜻.', '블렌디드보다 무조건 좋거나 비싼 건 아니에요.', 'single-malt-vs-blended'],
  ['나이', 'AGED 12 YEARS', '섞인 원액 중 가장 어린 술이 통에서 보낸 햇수예요.', '숫자가 없는 NAS 제품도 품질이 낮다는 뜻은 아니에요.', 'nas-vs-age'],
  ['지역', 'SPEYSIDE', '스코틀랜드의 생산 지역 이름이에요.', '지역은 힌트일 뿐, 같은 지역도 증류소마다 맛이 달라요.', 'scotch-regions'],
  ['통', 'SHERRY CASK', '셰리를 담았던 오크통에서 숙성했다는 표시예요.', '\'피니시\'라고 적혀 있으면 마지막에 잠깐 옮겨 담았다는 뜻이에요.', 'sherry-vs-bourbon'],
  ['도수', '43% ABV', '술 100ml 중 알코올이 43ml라는 뜻이에요.', '스카치는 최소 40%. 46% 이상이면 비냉각 여과를 함께 적는 경우가 많아요.', 'proof-vs-abv'],
];
const CHEATS = [
  ['12년은 가장 어린 술', '더 오래된 원액이 섞여 있어도 라벨에는 가장 어린 나이를 적어요.'],
  ['싱글 몰트 ≠ 무조건 비쌈', '\'싱글 몰트\'는 만드는 방식 이름이지 가격 등급이 아니에요.'],
  ['NAS ≠ 저급', '숙성 연수를 안 적었을 뿐이에요. 스카치라면 최소 3년은 숙성해요.'],
  ['버번은 새 오크통', '속을 태운 새 오크통을 써야 버번이라고 부를 수 있어요.'],
];
function showSlot(i) {
  const [name, , meaning, tip, id] = SLOTS[i];
  $('slotInfo').replaceChildren(
    el('h2', { textContent: name }), el('p', { textContent: meaning }), el('p', { textContent: '초보자 팁: ' + tip }),
    el('div', { className: 'row' }, link('관련 글: ' + storyById(id).title, SITE + storyById(id).path, 'btn')));
  $('bottle').querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', n === i));
}
function renderLabel() {
  $('bottle').replaceChildren(el('p', { textContent: 'WHIRINY · EXAMPLE' }), ...SLOTS.map(([name, text], i) =>
    el('button', { type: 'button', ariaPressed: 'false', onclick: () => showSlot(i) }, el('small', { textContent: name }), text)));
  $('cheats').replaceChildren(...CHEATS.map(([title, body]) =>
    el('div', { className: 'card' }, el('h3', { textContent: title }), el('p', { textContent: body }))));
  showSlot(0);
}

// ---------- 구매처 ----------
const shopFilter = { region: '전체', type: '전체' };
function shopCard(s) {
  const query = encodeURIComponent(`${s.name.replace(/\s*\(.*\)/, '')} ${(s.address || s.area).split(' ').slice(0, 2).join(' ')}`);
  return el('article', { className: 'card' },
    el('h3', { textContent: s.name }),
    el('p', { className: 'fine', textContent: `${s.region} · ${s.type} · ${s.category}` }),
    el('p', { textContent: s.address || s.area }),
    s.note && el('p', { className: 'fine', textContent: s.note }),
    el('p', {}, ...s.unverified.map((u) => el('span', { className: 'badge', textContent: `미확인: ${u}` }))),
    el('div', { className: 'row' },
      link('네이버 지도', s.place_url || `https://map.naver.com/p/search/${query}`, 'btn'),
      link('카카오맵', `https://map.kakao.com/link/search/${query}`, 'btn')));
}
function renderShops() {
  const words = $('shopQuery').value.trim().toLowerCase().split(/\s+/);
  const found = shops.filter((s) => ['region', 'type'].every((k) => shopFilter[k] === '전체' || s[k] === shopFilter[k]) &&
    words.every((w) => [s.name, s.address, s.area, s.category].join(' ').toLowerCase().includes(w)));
  $('shopCount').textContent = found.length ? `${found.length}곳` : '조건에 맞는 곳이 없어요.';
  $('shopList').replaceChildren(...found.map(shopCard));
}

// ---------- 관세 ----------
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';

function resetFx() {
  const code = $('currency').value;
  $('fx').value = rates.currencies[code].krw_per_unit;
  $('fx').disabled = code === 'KRW';
  $('fxLabel').textContent = `1 ${code} (원)`;
  $('fxUsdWrap').hidden = code === 'USD';
}
// 엔진의 toNum 은 "4O1"을 4로 읽으므로 계산 전에 문자열 전체를 검사한다. 상한 1e12 는 곱셈이 ∞ 가 되지 않게 하는 값.
const NUMBER = /^(NT\$|[₩¥€£$])?\s*((\d{1,3}(,\d{3})+|\d+)(\.\d*)?|\.\d+)$/;
function badFields() {
  // 통화 기호는 그 칸의 통화와 같을 때만 허용한다 (엔진은 기호를 버리므로 $500 이 500엔이 된다)
  const symbols = { price: rates.currencies[$('currency').value].symbol, exUsd: '$', fx: '₩', fxUsd: '₩' };
  return ['price', 'volume', 'bottles', 'exMl', 'exUsd', 'fx', 'fxUsd'].map($).filter((input) => {
    const text = input.value.trim();
    let bad = false;
    if (text && !input.disabled && !input.closest('[hidden]')) { // 공란은 엔진 기본값
      const match = NUMBER.exec(text);
      const n = match && (!match[1] || match[1] === symbols[input.id]) ? Number(text.replace(/[^\d.]/g, '')) : NaN;
      // 병 수 소수부는 Number 가 반올림하기 전에 문자열로 본다. 환율 하한은 환산값이 ∞ 가 되지 않게 한다.
      bad = !(n <= 1e12) || (input.id === 'bottles' && /\.\d*[1-9]/.test(text)) || (input.id.startsWith('fx') && n < 1e-6);
    }
    input.setAttribute('aria-invalid', bad);
    return bad;
  });
}
// 칸마다는 정상이어도 곱·환산·세금 합계가 안전한 정수 범위를 넘으면 그 계산에 쓰인 칸을 돌려준다
function unsafeFields(r) {
  const over = (...values) => values.some((n) => !(n <= Number.MAX_SAFE_INTEGER));
  const ids = [
    ...(over(r.priceKrw, r.priceUsd, r.totalUsd, r.purchaseKrw + r.totalBefore) ? ['price', 'bottles', 'fx', 'fxUsd'] : []),
    ...(over(r.totalMl) ? ['volume', 'bottles'] : []),
  ];
  return [...new Set(ids)].map($).filter((input) => !input.disabled && !input.closest('[hidden]'));
}
function renderDuty() {
  const box = $('dutyResult');
  const bad = badFields();
  if (bad.length) {
    box.replaceChildren(...bad.map((input) => el('p', {
      textContent: `'${input.labels[0].firstChild.textContent}' 칸을 확인해 주세요. ` +
        (input.id === 'bottles' ? '0 이상의 정수만 넣을 수 있어요.' : input.id.startsWith('fx') ? '0.000001 이상의 환율을 넣어 주세요.' : '0 이상의 숫자만 넣을 수 있어요. 통화 기호는 선택한 통화와 같아야 해요.'),
    })));
    return;
  }
  // 환율 칸을 비우면 엔진이 기준 환율로 되돌린다
  const r = calc({
    spirit: $('spirit').value, currency: $('currency').value, price: $('price').value.replace('NT', ''), volumeMl: $('volume').value,
    bottles: $('bottles').value, existingMl: $('exMl').value, existingUsd: $('exUsd').value,
    fxRate: $('fx').value, fxUsd: $('fxUsd').value,
  }, rules, rates);
  const unsafe = unsafeFields(r);
  if (unsafe.length) {
    unsafe.forEach((input) => input.setAttribute('aria-invalid', true));
    box.replaceChildren(...unsafe.map((input) => el('p', {
      textContent: `'${input.labels[0].firstChild.textContent}' 칸을 확인해 주세요. 함께 계산한 값이 너무 커서 계산할 수 없어요.`,
    })));
    return;
  }
  if (!r.hasPrice) {
    box.replaceChildren(el('p', { textContent: '가격·용량·병 수를 넣으면 바로 계산해요.' }));
    return;
  }
  const rows = r.within ? [] : [
    ['과세 병 수', `${r.taxedBottles}병 (면세 ${r.exemptBottles}병)`], ['과세가격', won(r.assessable)],
    ['관세 (감면 후)', won(r.duty)], ['주세', won(r.liquorTax)], ['교육세', won(r.educationTax)], ['부가세', won(r.vat)],
    ['감면 전 합계', won(r.totalBefore)],
  ];
  // 2자리로 반올림하면 한도와 같아 보이는 초과액만 자릿수를 늘린다 (엔진 오차 EPS 때문에 7자리 안에서 끝난다)
  let usdDigits = 2;
  while (r.overValue && Number(r.totalUsd.toFixed(usdDigits)) <= r.limitUsd) usdDigits++;
  const existingOver = r.existingUsd > r.limitUsd + EPS || r.existingMl > r.limitMl + EPS;
  rows.unshift(['합산 용량', `${r.totalMl.toLocaleString('ko-KR')}ml / 2,000ml`], ['합산 금액', `$${r.totalUsd.toLocaleString('en-US', { maximumFractionDigits: usdDigits })} / $400`]);
  box.replaceChildren(...[
    el('p', { textContent: r.within ? '면세 한도 안이에요' : '면세 한도 초과 · 이번에 입력한 병의 예상 세금 (자진신고 시)' }),
    el('strong', { id: 'dutyTotal', textContent: won(r.totalAfter) }),
    existingOver && el('p', { textContent: '이미 산 술만으로 면세 한도를 넘었어요. 기존 구매분 세금은 포함되지 않았어요.' }),
    el('dl', {}, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])),
    !r.within && el('p', { className: 'fine', textContent: '신고하지 않고 적발되면 감면 없이 가산세 40%(2년 내 반복 시 60%)가 붙어요.' }),
    ...rules.caveats.map((c) => el('p', { className: 'fine', textContent: c })),
  ].filter(Boolean));
}
function initDuty() {
  $('spirit').replaceChildren(...rules.calculator_spirits.map((s) => new Option(s.label, s.id)));
  $('currency').replaceChildren(...Object.entries(rates.currencies).map(([code, c]) => new Option(`${c.label} (${code})`, code)));
  $('fxUsd').value = rates.usd_krw;
  $('fxMeta').textContent = `환율 기준일 ${rates.as_of} · 세율 시행 ${rules.meta.effective_date} (확인 ${rules.meta.verified_date}). ${rates.note.split(' 현장')[0]}`;
  $('currency').onchange = () => { resetFx(); renderDuty(); };
  $('dutyForm').oninput = renderDuty;
  $('dutyForm').onsubmit = (e) => e.preventDefault();
  resetFx();
  renderDuty();
}

// ---------- 시작 ----------
async function load(name) {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}
async function init() {
  addEventListener('hashchange', route);
  route();
  try {
    const [s, shopData, taxRules, fxRates] = await Promise.all(['stories', 'shops', 'tax-rules', 'rates'].map(load));
    stories = s.stories; shops = shopData; rules = taxRules; rates = fxRates;
    renderQuiz();
    chips($('storyGroups'), s.groups, (v) => { storyGroup = v; renderStories(); });
    $('storyQuery').oninput = renderStories;
    renderStories();
    renderLabel();
    chips($('shopRegions'), ['서울', '경기 남부', '인천·경기 북부'], (v) => { shopFilter.region = v; renderShops(); });
    chips($('shopTypes'), ['리쿼샵', '바틀샵', '이마트', '트레이더스', '코스트코'], (v) => { shopFilter.type = v; renderShops(); });
    $('shopQuery').oninput = renderShops;
    renderShops();
    initDuty();
    document.body.dataset.ready = '1';
  } catch (error) {
    console.error(error);
    toast('데이터를 불러오지 못했어요. 파일을 직접 열지 말고 로컬 서버로 열어 주세요.');
    $('toast').hidden = false;
    clearTimeout(toast.timer);
  }
}
init();
