# AGENTS.md

## 프로젝트 개요

Virtual Piano(Touch Pianist 스타일) 웹 연주 앱과, [vp-sheets.arijan.dev](https://vp-sheets.arijan.dev)에서
악보를 긁어오는 Node.js 크롤링 백엔드로 구성된 소규모 프로젝트입니다.

- `server.js` — Express 크롤링 API 서버 (유일한 백엔드 파일)
- `public/index.html` — 프론트엔드 전체(HTML + CSS + JS 단일 파일, 빌드 없음)
- UI 텍스트, 주석, 에러 메시지는 **한국어**로 작성합니다.

## 기술 스택

- Node.js (CommonJS, `"type": "commonjs"`)
- Express 5, cors, axios, cheerio
- 프론트엔드: 바닐라 JS + Canvas 2D + Web Audio API
- Tailwind CSS와 Font Awesome은 **CDN**에서 로드 (npm 패키지 아님, 빌드 파이프라인 없음)

## 실행

```bash
npm install
npm start          # = node server.js, 기본 포트 3000
```

- 포트 변경: `PORT=4000 npm start` (Windows PowerShell: `$env:PORT=4000; npm start`)
- `public/`는 서버가 정적 서빙하지 않습니다. `index.html`은 파일로 직접 열거나 별도 정적 서버로 띄워야 합니다.
- 프론트엔드의 `API_BASE_URL`은 `http://localhost:3000`으로 하드코딩되어 있습니다. 포트를 바꾸면
  `public/index.html`의 해당 상수도 함께 수정하세요.

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/search?q={query}` | vp-sheets 검색 결과를 크롤링해 `{ success, count, data[] }` 반환 |
| GET | `/api/sheet?url={sheetUrl}` | 곡 상세 페이지에서 악보 텍스트를 추출해 `{ success, url, sheet }` 반환 |

- 검색 결과가 0건이면 서버가 폴백 항목(`rawSheet` 포함)을 1건 만들어 반환합니다. 프론트엔드는
  `rawSheet`가 있으면 상세 요청 없이 그대로 사용합니다.
- 외부 요청은 공통으로 브라우저 User-Agent와 8초 타임아웃을 사용합니다. 새 크롤링 엔드포인트도
  같은 패턴(axios + cheerio + `try/catch` → `{ error, message }`)을 따르세요.

## 프론트엔드 구조 (`public/index.html`)

- `VP_KEY_MAP` — Virtual Piano 61키 표준 매핑(MIDI 36~96). 임의로 바꾸지 마세요. 악보 문자열의
  키 문자 해석과 렌더링 음높이가 모두 이 맵에 의존합니다.
- `parseVPSheet(text)` — 악보 문자열을 `{ chord, midis, time }` 스텝 배열로 변환합니다.
  - `[...]`는 화음, 공백/개행은 쉼표, `-`/`~`는 1박, `|`/`/`는 1.5박 지연.
  - `Title:`, `BPM:` 같은 메타데이터 줄과 `#`, `//`, `[Verse]` 류의 섹션 표기는 먼저 제거됩니다.
- `PRESETS` / `LIBRARY_ITEMS` — 기본 제공 곡. 새 프리셋을 추가하면 `<select id="presetSelect">`
  옵션과 `LIBRARY_ITEMS`도 같이 갱신하세요.
- 애니메이션은 `requestAnimationFrame` 기반 `render()` 루프에서 처리합니다. 파티클/리플 배열이
  계속 커지지 않도록 정리 로직을 유지하세요.
- 오디오는 사용자 제스처 이후 `AudioContext`를 생성/재개하는 현재 방식을 유지하세요.

## 코드 스타일

- 들여쓰기는 4칸, 세미콜론 사용, `const`/`let`만 사용(`var` 금지).
- 새 파일은 만들지 말고 기존 두 파일 구조를 우선 유지하세요. 프론트엔드 로직이 커지면 그때 분리를 제안하세요.
- 사용자에게 보이는 메시지와 로그는 한국어, 식별자는 영어 camelCase를 사용합니다.
- 주석은 기존 스타일대로 `/** ... */` 블록으로 라우트/함수 역할을 짧게 설명합니다.

## 검증

자동화된 테스트/린트는 아직 없습니다(`npm test`는 placeholder). 변경 후 아래를 직접 확인하세요.

```bash
npm start
curl "http://localhost:3000/api/search?q=canon"     # success:true, data 배열 확인
curl "http://localhost:3000/api/sheet?url=<경로>"   # sheet 문자열 확인
```

프론트엔드는 `index.html`을 열어 곡 선택 → 키 입력/클릭으로 연주 → 악보 검색 모달 →
`악보 적용 & 연주`까지 수동 확인합니다. 크롤링은 대상 사이트 DOM 변경에 취약하므로,
셀렉터를 수정할 때는 `.sheet-card, .song-card, tr.sheet-row, ...` 폴백 목록을 함께 검토하세요.

## 주의사항

- 외부 사이트 구조에 의존하는 스크레이퍼입니다. 대상 사이트의 이용 약관과 요청 빈도를 고려하세요.
- 크롤링 결과를 `innerHTML`로 삽입하는 코드가 있습니다. 새 필드를 렌더링할 때는 이스케이프를 추가하세요.
- `node_modules/`는 커밋하지 않습니다.
