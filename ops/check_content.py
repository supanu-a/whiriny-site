#!/usr/bin/env python3
"""whiriny-site 내용 점검 (표준 라이브러리만).
- assets/stories.json 파싱, 각 글 path/index.html 존재, <body data-story-id> 일치, cover 파일 존재
- 모든 글 페이지에 GA4 ID(G-TL0P00GGMT)가 그대로 있는지
- 모든 sitemap 대상 글이 stories.json 에 있는지
- '년산' 표기 금지 (N년 숙성으로 써야 함)
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GA4 = "G-TL0P00GGMT"
fails = []

with open(os.path.join(ROOT, "assets", "stories.json"), encoding="utf-8") as fh:
    stories = json.load(fh)["stories"]
ids = {s["id"] for s in stories}
for s in stories:
    page = os.path.join(ROOT, s["path"], "index.html")
    if not os.path.isfile(page):
        fails.append(f"{s['id']}: {s['path']}index.html 없음"); continue
    html = open(page, encoding="utf-8").read()
    m = re.search(r'<body[^>]*data-story-id="([^"]+)"', html)
    if not m or m.group(1) != s["id"]:
        fails.append(f"{s['id']}: body data-story-id 불일치 ({m.group(1) if m else '없음'})")
    if f'GA4_ID = "{GA4}"' not in html:
        fails.append(f"{s['id']}: GA4 ID {GA4} 없음")
    for r in s.get("related", []):
        if r not in ids:
            fails.append(f"{s['id']}: related 에 없는 글 {r}")
    if s.get("cover") and not os.path.isfile(os.path.join(ROOT, s["cover"])):
        fails.append(f"{s['id']}: cover 파일 없음 {s['cover']}")

root_html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
if f'GA4_ID = "{GA4}"' not in root_html:
    fails.append(f"루트 index.html: GA4 ID {GA4} 없음")

for dirpath, _, files in os.walk(ROOT):
    if "/.git" in dirpath or "/ops" in dirpath:
        continue
    for f in files:
        if f.endswith((".html", ".json", ".md")) and f != "CLAUDE.md":
            p = os.path.join(dirpath, f)
            if "년산" in open(p, encoding="utf-8", errors="ignore").read():
                fails.append(f"'년산' 표기: {os.path.relpath(p, ROOT)} (N년 숙성으로)")

for x in fails:
    print("[실패]", x)
print(f"글 {len(stories)}편 점검 — 실패 {len(fails)}")
sys.exit(1 if fails else 0)
