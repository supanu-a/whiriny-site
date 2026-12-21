# 위스키 인문학 (@whi_riny) 읽기 페이지

인스타 카드뉴스 위스키 인문학을 한 페이지로 읽는 2주 테스트용 사이트예요.

- `ep07/index.html`: EP.07 '천사의 몫'은 정말 오래된 전통일까
- `index.html`: `ep07/`로 이동 (쿼리 문자열 유지)

## 측정
- GA4: `ep07/index.html` 맨 위 `const GA4_ID`에 측정 ID(G-TL0P00GGMT)가 들어 있어요. 비우면 아무것도 보내지 않아요.
- `scroll_70`: 페이지 70%를 처음 넘을 때 한 번 (`episode: 'ep07'`)
- `next_topic_click`: 하단 다음 주제 클릭 (`topic`)
- 인스타 유입: 프로필 링크에 `?utm_source=instagram`을 달면 GA4가 소스로 잡고, 이벤트에도 `from_instagram`이 붙어요.
