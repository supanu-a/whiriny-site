# 위스키 인문학 (@whi_riny) 읽기 페이지

인스타 카드뉴스 위스키 인문학을 한 페이지로 읽는 사이트예요. (2주 테스트)

## 페이지

| 글 id | 경로 | 제목 |
| --- | --- | --- |
| `ep07` | `ep07/` | '천사의 몫'은 정말 오래된 전통일까 |
| `devils-cut` | `devils-cut/` | '악마의 몫'은 정말 사라진 것일까 |
| `whisky-color` | `whisky-color/` | 위스키는 왜 투명하게 태어나 갈색이 될까 |
| `water-of-life` | `water-of-life/` | '생명의 물' 위스키 이름의 어원 |
| `whisky-vs-whiskey` | `whisky-vs-whiskey/` | whisky vs whiskey — 왜 'e'가 붙고 빠질까 |
| `sherry-vs-bourbon` | `sherry-vs-bourbon/` | 셰리 캐스크 vs 버번 캐스크 — 같은 술인데 왜 맛과 색이 다를까 |
| `single-malt-vs-blended` | `single-malt-vs-blended/` | 싱글 몰트 vs 블렌디드 — '싱글'은 통 하나라는 뜻이 아니다? |
| `peat` | `peat/` | 피트(Peat) — 왜 병원 소독약 냄새가 매력적일까 |
| `three-year-rule` | `three-year-rule/` | 스카치는 왜 3년 이상 숙성할까 — 법으로 정한 기다림 |
| `chill-filtration` | `chill-filtration/` | 냉각 여과 vs 비냉각 여과 — 물 타면 왜 뿌옇게 변할까 |

- `index.html`: 전체 목록 페이지(루트). 최신 3편을 `NEW`로 먼저 보여주고, 아래에 `assets/stories.json` 전체를 최신순 카드(표지·제목·한 줄 부제)로 그립니다. 스크립트를 못 불러오면 HTML에 적어 둔 정적 목록이 그대로 남아요. 루트에도 `링크 복사` 버튼과 GA4·`scroll_70`·`utm_source` 전파가 들어 있습니다.
- 각 글 폴더: `index.html` + `assets/`(일러스트 — `ep07`은 `.webp`·`.png`, 나머지 9편은 `.webp`)
- 공용: `assets/stories.json`(글 목록), `assets/related.js`(연관 글 무작위 추천)

## 측정 (GA4)

- GA4 측정 ID `G-TL0P00GGMT` — 모든 글의 `index.html` 맨 위 `const GA4_ID`에 들어 있어요. 비우면 아무것도 보내지 않아요.
- `scroll_70`: 페이지 70%를 처음 넘을 때 한 번 (`episode: '<글 id>'`, `from_instagram`)
- `next_topic_click`: 하단 '다음에 읽을 이야기' 클릭 (`topic`, `from_ep`, `to_ep`, `utm_source`, `episode`, `from_instagram`)
- 인스타 유입: 링크에 `?utm_source=instagram`을 달면 GA4가 소스로 잡고, 이벤트에 `from_instagram`이 붙으며, 하단 추천 링크에도 `utm_source`가 그대로 따라붙어요.
- 루트 목록(`/`): `story_click`(카드 클릭, `to_ep`, `topic`, `utm_source`), `scroll_70`(`episode: 'index'`), `링크 복사`(utm_*를 뺀 루트 주소 복사). 주소에 `utm_*`가 있으면 모든 카드 링크에 그대로 붙고, `utm_source`는 `sessionStorage('whi_src')`에 기억해 둡니다.
- D0(2026-12-21) 기준 `ep07/`의 주소와 측정 코드는 그대로 유지합니다.

## 연관 글 무작위 추천 (`assets/stories.json` + `assets/related.js`)

하단 **다음에 읽을 이야기**는 매번 같은 3개가 아니라, 내용이 이어지는 글들 중에서 **무작위로 최대 3개**를 보여줍니다. 무관한 글이 섞이지 않도록 규칙은 이래요.

1. `stories.json`의 현재 글(`<body data-story-id="...">`) 항목을 읽는다.
2. **자기 자신은 제외**.
3. **후보 조건**: `related` 목록에 있거나, `tags`가 1개 이상 겹치는 글만 후보.
4. **점수**: `related`에 있으면 +3, 겹치는 태그 1개당 +1. (점수가 0이면 절대 추천하지 않음)
5. 점수 높은 순으로 정렬해 **상위 풀(최대 6개)**을 만들고, 그 안에서 무작위로 섞어 **최대 3개**를 보여준다.
6. 후보가 3개보다 적으면 **있는 만큼만** 보여준다. 무관한 글로 채우지 않는다.
7. `stories.json`을 못 읽으면 각 HTML에 적어 둔 **기본 링크**가 그대로 남는다(스크립트 없이도 이동 가능).

## 하루 3편을 추가하는 루틴

새 글을 만들 때 **코드는 건드리지 않아도** 됩니다. 루트 목록(`/`)도 `stories.json`을 읽어 그리므로, 배열 끝에 새 항목을 더하면 루트의 `최신 3편`(NEW)과 `전체 목차`에 자동으로 붙습니다.

1. 새 글 폴더(`slug/index.html`, `slug/assets/`)를 만든다. 기존 글의 `<body data-story-id="slug">`, GA4 스니펫, `scroll_70` 스크립트, 하단 `data-related-list`와 `<script src="../assets/related.js" defer>`를 그대로 복사해 본문만 바꾼다.
2. `assets/stories.json`의 `stories` 배열에 항목 하나를 더한다:
   ```json
   {
     "id": "slug",
     "eyebrow": "CRAFT · 숙성",
     "title": "카드에 보일 제목",
     "subtitle": "한 줄 부제",
     "path": "slug/",
     "tags": ["숙성", "오크통"],
     "related": ["ep07", "devils-cut"],
     "cover": "slug/assets/cover-slug.webp"
   }
   ```
   - `cover`: 루트 목록 카드에 쓸 표지 이미지 경로(보통 `slug/assets/cover-*.webp`). 빠져 있으면 루트가 글의 `og:image`에서 표지를 대신 찾고, 그것도 없으면 기본 패널을 보여줍니다.
   - `tags`: 주제 태그. **내용이 실제로 이어지는 글과만** 겹치게 설계한다(예: 숙성·오크통·색·제조 / 어원·역사·용어·스코틀랜드).
   - `related`: 직접 이어 읽으면 좋은 글의 `id`를 적는다. 점수가 더 높아 우선 추천된다.
3. 기존 글들이 새 글을 추천하게 하려면, 기존 항목의 `related`와 `tags`도 다듬는다. (태그만 겹쳐도 후보가 되지만, 직접 연결은 `related`에 넣는 쪽이 확실하다)
4. 각 글 하단 `.topics` 안의 기본 링크 3개는 `related.js`가 실패했을 때를 위한 안전장치이므로 새 글에 맞게 함께 고쳐 둔다.
5. 로컬 확인: 저장소 루트에서 `python3 -m http.server 8000` → `http://localhost:8000/ep07/`, `http://localhost:8000/slug/` 열어 하단 3개·랜덤 변화·콘솔 오류를 본다.
