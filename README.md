# 🧳 딸깍여행 — DDALKAK TRAVEL V2.0 (Phase 1 PWA)

> **여행 준비는 딸깍, 설렘은 가득!**
> 목적지와 날짜만 고르면 3가지 콘셉트의 국내 여행 일정과 예상 경비를 만들어 주는 프리미엄 모바일 여행 플래너입니다.

- **버전**: V2.0.0-r2 (Pretendard Variable 폰트 · 한눈에 보기 UI 개편)
- **형태**: 빌드 도구 없이 바로 실행되는 정적 PWA (HTML + CSS + ES Modules)
- **디자인**: Pretendard Variable · 딥 네이비 `#121A2B` · 크림 화이트 `#FAF8F4` · 샴페인 골드 `#C5A059` · 베이지 `#EDE7DC`
- **설계 문서**: [`docs/01-architecture.md`](docs/01-architecture.md) · [`docs/02-wireframes-and-flows.md`](docs/02-wireframes-and-flows.md) · [`docs/03-database-schema.md`](docs/03-database-schema.md) · [`docs/04-api-and-cost.md`](docs/04-api-and-cost.md) · [`docs/05-roadmap.md`](docs/05-roadmap.md)

---

## 1. 지금 되는 것 (Phase 1 실제 동작)

| 화면 | 실제 동작 |
|---|---|
| **홈** | 프리미엄 매거진 히어로 배너, 슬로건, `딸깍! 여행 만들기` CTA, 인기 5개 지역(제주·부산·경주·여수·강릉) 바로 시작 카드, 최근 저장한 여행 미리보기, 하단 고정 네비(홈/만들기/나의 여행/가이드) |
| **만들기** | 출발 지역, 목적지(추천 칩 + 직접 입력), 출발일·귀가일(박수 자동 계산), 성인·어린이 스테퍼, 총 예산(+빠른 금액 칩), 접이식 선택 정보(동행 유형·이동 수단·여행 스타일·숙박 스타일·음식 취향·여행 강도·특별 조건) |
| **3콘셉트** | A 힐링 프리미엄 / B 로컬 미식 탐방 / C 액티비티 어드벤처. `샘플 데이터` 배지, 총·1인 예상 비용, 숙소·음식점·관광지 요약, 이동 거리·시간, 피로도, 추천 대상, **100점 7항목 완성도 점수**(미검증 항목 감점·"검증 미완료" 표기) |
| **상세 일정** | 일차 탭, 시간순 타임라인(체류시간·이동시간·예상비용), 장소 상세 바텀시트(네이버 지도·카카오맵·길찾기·리뷰 검색·예약처 검색), **[장소 교체]**(같은 지역·유형 후보로 교체 시 비용·거리·시간 자동 재계산), **[비 오는 날 실내 보기]** 수동 미리보기 토글(원래 일정 복구), 날짜별 **SVG 동선 미리보기** |
| **경비 계산** | 숙박·식비·교통·입장료·체험·기타 바 차트, 총액·1인당·날짜별 지출, 예산 초과 배지, 예약 완료 금액 vs 미예약 금액(예약 토글과 실시간 연동) |
| **예약 관리** | 예약 필요/예약 없이 방문 가능 구분, 외부 예약처 검색 링크, [예약 완료] 토글, 예약번호 입력 저장 |
| **나의 여행** | localStorage 영구 저장, 목록·이어 보기·삭제, 준비물 체크리스트(기본 6항목 + 직접 추가/삭제/체크), 동행자 공유(일정 요약 클립보드 복사 + Web Share API 지원 시 호출) |
| **가이드** | 샘플 데이터(로컬)·TourAPI·카카오맵·기상청·LLM·Supabase 연결 상태 대시보드, 미연동 이유와 대안, 관련 설계 문서 링크, 데이터 출처 배지 규칙 |

### 5개 샘플 지역
제주 · 부산 · 경주 · 여수 · 강릉 — 지역별 20~30곳의 샘플 장소(숙소·음식점·카페·관광지·체험)로 실제 동선·거리(Haversine 근사치 × 도로계수 1.28)·시간·비용을 계산합니다.

### 그 외 지역 (예: 대구·통영·전주)
실제 없는 가게를 지어내지 않습니다. `"해당 지역은 TourAPI 연동 전이라 구조 미리보기 모드로 생성됩니다 — 실제 장소 정보는 '정보 확인 필요'로 표시됩니다"` 안내와 함께 **템플릿 슬롯** 일정이 생성되고, 모든 장소가 `정보 확인 필요` 배지로 표시됩니다.

---

## 2. 로컬 실행 방법

ES Modules를 사용하므로 `file://`이 아니라 **로컬 HTTP 서버**로 여세요.

```bash
cd projects/ddalkak-travel
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080/ 접속
```

- 모바일 화면으로 보려면: 데스크톱 브라우저 개발자도구 → 기기 툴바 → 390×844 선택.
- `http://localhost:8080/preview.html` → 390×844 기기 프레임 안에 앱을 넣어 둔 미리보기(스크린샷·시연용).
- 서비스 워커(PWA 오프라인 캐시)는 `localhost` 또는 HTTPS에서만 등록됩니다. 정적 서버로 띄우면 첫 방문 후 오프라인에서도 열립니다.
- 설치: Chrome 주소창의 "앱 설치" 아이콘 또는 메뉴 → "앱 설치"로 홈 화면에 추가할 수 있습니다.

### 설정 (`config.js`)

`config.js`는 저장소에 포함된 **빈 설정 파일**입니다. 키는 모두 빈 문자열이며, 아래처럼 채웁니다.

```js
export const CONFIG = {
  KAKAO_JS_KEY: '',            // 카카오맵 JavaScript 키 (도메인 등록 후 입력)
  KAKAO_MAP_ENABLED: false,    // true + 위 키 입력 시 실제 카카오 지도
  API_PROXY_BASE_URL: '',      // Phase 2: 'https://<프로젝트>.vercel.app/api'
  SUPABASE_URL: '',            // Phase 2: Supabase 프로젝트 URL
  SUPABASE_ANON_KEY: '',       // Phase 2: 공개 anon 키 (RLS 필수)
  APP_NAME: '딸깍여행',
  APP_VERSION: '2.0.0-phase1',
  SERVICE_WORKER_ENABLED: true,
  DEBUG: false
};
```

> ⚠️ `config.js`는 브라우저에 그대로 전달됩니다. **비밀 키(TourAPI·기상청·LLM·Kakao REST·Supabase service_role)는 절대 넣지 마세요.** 그 키들은 Phase 2 서버리스 프록시의 환경변수에만 둡니다. 카카오맵 JavaScript 키만 "도메인 제한"이 걸린 공개용 키로 `config.js`에 둡니다.
> `config.example.js`는 동일 내용의 템플릿입니다.

---

## 3. 배포 방법

### 3.1 GitHub Pages (정적, 무료 · 서버리스 기능 없음)

1. GitHub에 저장소 생성 → 이 폴더의 내용을 push.
   ```bash
   git init
   git add .
   git commit -m "딸깍여행 V2.0 Phase 1 PWA"
   git branch -M main
   git remote add origin https://github.com/<아이디>/<저장소>.git
   git push -u origin main
   ```
2. 저장소 Settings → **Pages** → Build and deployment: Source `Deploy from a branch`, Branch `main` / `/ (root)` → Save.
3. 1~2분 후 `https://<아이디>.github.io/<저장소>/` 에서 열립니다. (모든 경로가 상대 경로라 하위 경로 배포에서도 동작)
4. 카카오맵을 켤 경우 developers.kakao.com → 플랫폼 → Web → 사이트 도메인에 `https://<아이디>.github.io` 등록.

### 3.2 Vercel (권장 · Phase 2 서버리스 프록시까지)

1. [vercel.com](https://vercel.com) → Add New → Project → GitHub 저장소 연결.
2. Framework Preset: **Other** · Root Directory: `projects/ddalkak-travel` (저장소 루트가 이 폴더면 그대로) · Build Command 없음 · Output Directory `.`
3. Deploy → `https://<프로젝트>.vercel.app/` 발급.
4. Phase 2에서 `/api/*` 함수와 환경변수(`TOURAPI_KEY`, `KMA_API_KEY`, `LLM_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)를 추가합니다. 상세는 `docs/04-api-and-cost.md`.
5. Vercel Hobby는 비상업 프로젝트용입니다. 상업화 시 Pro 전환을 검토하세요.

### 3.3 Cloudflare Pages / Netlify
정적 사이트로 그대로 배포 가능합니다(빌드 명령 없음, 출력 디렉터리 `.`). 서버리스 함수는 각 플랫폼의 Functions/Edge Functions로 같은 `/api/*` 구조를 옮기면 됩니다.

---

## 4. 프로젝트 구조

```
projects/ddalkak-travel/
├── index.html                  앱 진입점 (ES Module 로드, PWA 메타)
├── preview.html                데스크톱용 390×844 모바일 프레임 미리보기
├── manifest.webmanifest        PWA 매니페스트 (이름·아이콘·테마색·바로가기)
├── sw.js                       서비스 워커 (앱 셸 오프라인 캐시, network-first)
├── config.js                   설정 (키 없음 · 빈 값)
├── config.example.js           설정 템플릿
├── css/
│   └── styles.css              프리미엄 호텔·매거진 무드 스타일 (모바일 우선 480px)
├── js/
│   ├── app.js                  상태·라우팅·이벤트 위임·저장·공유·PWA 등록
│   ├── data/
│   │   └── sampleData.js       콘셉트 3종 · 지역 5곳 · 샘플 장소 127곳
│   ├── services/
│   │   ├── dataProvider.js     지역 해석 · 출처 배지 · 교체 후보 · 연결 상태
│   │   ├── planner.js          3콘셉트 생성 · Haversine 동선 · 재계산 · 날씨 대체 · 교체 · 공유 텍스트
│   │   ├── scoring.js          100점 7항목 완성도 점수
│   │   ├── links.js            네이버 지도 · 카카오맵 · 길찾기 · 리뷰 · 예약처 링크
│   │   ├── storage.js          localStorage 영구 저장
│   │   └── mapAdapter.js       카카오맵 JS SDK 어댑터 (키 등록 시 활성)
│   └── ui/
│       └── components.js       화면 렌더러 (카드 · 점수바 · 타임라인 · 시트 · SVG 지도)
├── assets/
│   ├── hero.png                히어로 배너 (제주 오션뷰 테라스)
│   ├── healing.png             A. 힐링 프리미엄 (한옥 스파)
│   ├── gourmet.png             B. 로컬 미식 탐방 (한국 미식 한상)
│   ├── activity.png            C. 액티비티 어드벤처 (해안 케이블카)
│   ├── icon-512.png / icon-192.png / apple-touch-icon.png
└── docs/
    ├── 01-architecture.md      전체 시스템 아키텍처 · API 키 보안 · Android 확장
    ├── 02-wireframes-and-flows.md  STEP 1~9 화면 구성도 · 사용자 흐름
    ├── 03-database-schema.md   DB 스키마 · data_source · RLS · localStorage 매핑
    ├── 04-api-and-cost.md      API 목록 · 예상 비용 · 호출제한 · 발급 절차
    └── 05-roadmap.md           STEP 1~11 단계별 작업 계획
```

---

## 5. 미연동 기능 — 이유와 대안

Phase 1은 **키 없이·서버 없이** 실제로 동작하는 PWA입니다. 아래 기능은 의도적으로 아직 연결하지 않았고, 화면에서 그 사실을 숨기지 않습니다.

| 미연동 기능 | 왜 지금 연결하지 않았나 | 지금의 대안 (실제 동작) | 연결 방법 (Phase 2) |
|---|---|---|---|
| **TourAPI 실데이터** | 서비스 키는 브라우저에 노출하면 안 되므로 서버리스 프록시 뒤에만 둘 수 있음. 프록시 미배포 | 제주·부산·경주·여수·강릉 샘플 데이터로 동선·비용 계산. 그 외 지역은 "정보 확인 필요" 템플릿 슬롯(없는 가게를 지어내지 않음) | Vercel `/api/tourapi` + `TOURAPI_KEY` → `dataProvider` 어댑터 (`docs/04-api-and-cost.md`) |
| **카카오맵 실제 지도** | JavaScript 키와 사이트 도메인 등록이 필요 | 실제 위·경도를 상대 좌표로 투영한 **SVG 동선 미리보기**(번호 핀·숙소 핀·이동 선·범례) + "카카오맵 API 연결 전" 라벨 | `config.js`에 `KAKAO_JS_KEY` 입력 + `KAKAO_MAP_ENABLED: true` → `mapAdapter.js`가 자동 활성화 |
| **기상청 단기예보** | 인증키·프록시 필요. | **"비 오는 날 실내 보기" 수동 미리보기 토글** — 야외 관광지를 같은 지역 실내 대체 장소로 바꾸고 비용·동선 재계산, 원래 일정 복구 가능. 화면에 "실시간 기상청 API 연동 전 — 수동 미리보기" 명시 | `/api/weather` 프록시 → 강수확률 기준 자동 제안 |
| **LLM 일정 조정·검증** | API 키·비용 상한 필요 | 규칙 기반 플래너(콘셉트 가중치·근접성·취향·강도). "특별 조건"은 요약·공유 텍스트에 보관 | `/api/llm` 프록시 + 캐시·상한, 결과 검증 후 반영 |
| **Supabase 저장·로그인** | 프로젝트·스키마·RLS 미배포 | **localStorage 영구 저장** — 새로고침·재방문 후에도 유지(이 기기 한정) | Supabase 프로젝트 + `docs/03-database-schema.md` DDL·RLS |
| **Android 앱** | 웹 PWA 완성 후 포장 단계 | PWA로 홈 화면에 설치 가능(standalone) | TWA 또는 Capacitor (아래 6장) |

> 외부 링크(네이버 지도·카카오맵 검색·구글 지도 길찾기·네이버 검색 리뷰/예약처)는 API 키 없이 실제로 열리는 공개 URL이라 Phase 1에서도 모두 동작합니다. 샘플 데이터 기준의 **검색 링크**이므로 실제 업체·영업 정보는 검색 결과에서 확인하도록 안내합니다.

### 데이터 정직성 규칙
- `샘플 데이터` 배지: Phase 1 로컬 샘플(가격·영업정보는 예시). 샘플 지역의 공공 관광지는 실제 명칭·대략 좌표를 사용했고, 숙소·음식점·카페·체험은 "(샘플)"이 붙은 예시 업체입니다.
- `정보 확인 필요` 배지: TourAPI 연동 전 템플릿 슬롯 / 실제 장소가 아님.
- `data_source` 값: `sample` · `placeholder` · (Phase 2) `tourapi` · `kakao` · `llm_verified` · `user_entered`.
- 완성도 점수의 "장소 데이터 검증(15점)"은 샘플·템플릿일 때 0점 처리되고 `검증 미완료`로 표시됩니다(실데이터 연동 시 비율대로 득점).

---

## 6. Android 앱 확장 가이드

PWA가 표준 manifest·service worker·HTTPS를 갖추고 있어 두 가지 방식으로 최소 수정 포장이 가능합니다.

### 6.1 TWA (Trusted Web Activity) — 권장 1순위
1. PWA를 HTTPS 도메인에 배포(Vercel/GitHub Pages).
2. 도메인 루트에 `/.well-known/assetlinks.json` 배치(앱 패키지명 + 서명 SHA-256 지문).
3. [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) 또는 [PWABuilder](https://www.pwabuilder.com/)로 프로젝트 생성 → `manifest.webmanifest`의 `start_url`·`icons`·`theme_color` 그대로 사용 → AAB/APK 빌드.
4. Play Console 내부 테스트 트랙 → 심사 → 출시. 주소창 없는 전체 화면으로 PWA가 실행됩니다.

### 6.2 Capacitor — 네이티브 기능이 필요할 때
```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "딸깍여행" com.example.ddalkak --web-dir=.
# capacitor.config.ts: webDir: '.' (또는 복사한 www 폴더), server.androidScheme: 'https'
npx cap add android
npx cap open android   # Android Studio에서 빌드
```
- 추가 플러그인 예: `@capacitor/share`(공유 시트), `@capacitor/push-notifications`(예약 알림), `@capacitor/geolocation`.
- `docs/01-architecture.md` 6장에 두 방식의 비교가 있습니다.

---

## 7. 테스트·검증

- **문법 검사**: 모든 JS 파일 `node --check` 통과(또는 Python `esprima` 파싱).
- **로직 테스트**: 5개 지역 × 강도 × 기간 조합에서 일정·비용·점수·날씨 토글·장소 교체·복구를 검증(Node 기반 테스트, 개발용 스크립트로 배포물에는 포함하지 않음).
- **브라우저 검증(모바일 390×844)**: 홈 → 목적지 선택 → 만들기 → 3콘셉트 → 상세 → 일차 탭 → 장소 시트 → 비 오는 날 토글/복구 → 장소 교체 → 경비 계산 → 예약 토글·예약번호 → 저장 → 새로고침 후 유지 → 가이드 탭, 콘솔 에러 0건.
- 스크린샷: `downloads/ddalkak-01-home.png` ~ `ddalkak-05-budget-booking.png` (요청 산출물).

### 알려진 한계 (Phase 1)
- 여행 데이터는 이 기기의 브라우저 localStorage에만 저장됩니다(시크릿 모드·저장소 삭제 시 사라짐, 기기 간 동기화 없음).
- 샘플 가격·영업시간·좌표는 예시이며 실제와 다를 수 있습니다.
- 어린이 요금은 성인과 동일하게 추정합니다.
- 단기예보 범위(약 3일) 밖 날짜는 자동 날씨 대응이 불가능합니다(Phase 2에서도 수동 토글 유지).
- 카카오맵 어댑터는 키 등록 전이라 실지도 렌더링은 실제 키로 검증되지 않았습니다(코드 경로와 폴백만 준비).

---

## 8. 라이선스·면책

- 이 프로젝트는 개인용 여행 플래너입니다. Phase 1의 샘플 데이터는 예시이며 실제 영업 정보를 보장하지 않습니다.
- TourAPI 등 외부 데이터 연동 시 각 제공처의 약관·공공누리 표시 조건을 준수해야 합니다(`docs/04-api-and-cost.md`).
- 생성 이미지(`assets/*.png`)는 이 프로젝트를 위해 `images` 명령으로 새로 생성한 이미지입니다(외부 URL 없음).
