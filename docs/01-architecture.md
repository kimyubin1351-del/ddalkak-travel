# 01. 전체 시스템 아키텍처 — 딸깍여행 V2.0

> 문서 버전: 2026-12-20 · 대상: 딸깍여행(DDALKAK TRAVEL) V2.0
> Phase 1(이 저장소의 PWA)은 **빌드 도구 없는 정적 HTML/CSS/ES Modules**로 바로 실행되며, Phase 2에서 아래 서버리스 프록시·실데이터·DB가 순서대로 붙습니다.

---

## 1. 설계 원칙

1. **단계별 개발**: 모든 기능을 한 번에 만들지 않고, 단계(Phase 1~11)마다 직접 실행·테스트할 수 있는 결과물을 냅니다.
2. **데이터 출처의 정직성**: 샘플·템플릿·실데이터를 `data_source`로 명확히 구분하고, 화면의 배지로 사용자에게 숨기지 않습니다.
3. **키는 브라우저 밖에**: TourAPI·기상청·LLM·DB 서비스 키는 서버리스 프록시의 환경변수에만 둡니다. 브라우저에는 도메인 제한이 걸린 카카오맵 JS 키와 Supabase anon 키(RLS 전제)만 선택적으로 노출합니다.
4. **기기 우선의 오프라인 동작**: Phase 1은 네트워크 없이도 PWA로 열리고, 여행 데이터는 `localStorage`에 보관합니다. 서버가 없어도 핵심 기능이 모두 동작해야 합니다.
5. **확장 가능한 어댑터**: UI는 `dataProvider` 인터페이스만 바라보게 하고, 지도는 `mapAdapter`로 분리해 Phase 2에서 실제 SDK로 교체합니다.
6. **모바일·앱 동시 대비**: 표준 PWA(manifest + service worker + HTTPS)로 만들어 두면 Android는 TWA(Trusted Web Activity) 또는 Capacitor로 최소 수정으로 포장할 수 있습니다.

---

## 2. 전체 구성도

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              사용자 기기 (모바일)                              │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  딸깍여행 PWA (정적 SPA · ES Modules · 빌드 도구 없음)                    │  │
│  │                                                                        │  │
│  │  index.html + css/styles.css + manifest.webmanifest + sw.js            │  │
│  │  ┌─────────────────────────────── js/ ────────────────────────────────┐ │  │
│  │  │ app.js            상태·화면 전환·이벤트 위임·PWA 등록              │ │  │
│  │  │ ui/components.js  화면/카드/시트/모달/SVG 동선 미리보기 렌더러       │ │  │
│  │  │ data/sampleData.js 5개 지역 샘플 장소 데이터 (dataSource=sample)    │ │  │
│  │  │ services/dataProvider.js  지역 해석 · 출처 배지 · 교체 후보 · 연결상태│ │  │
│  │  │ services/planner.js  3콘셉트 일정 생성 · Haversine 동선 · 재계산     │ │  │
│  │  │ services/scoring.js  100점 7항목 완성도 점수                          │ │  │
│  │  │ services/links.js    네이버/카카오 지도 · 길찾기 · 리뷰 · 예약 링크   │ │  │
│  │  │ services/storage.js  localStorage 영구 저장 (여행·예약·체크리스트)   │ │  │
│  │  │ services/mapAdapter.js  카카오맵 JS SDK 어댑터 (키 등록 시 활성)      │ │  │
│  │  └────────────────────────────────────────────────────────────────────┘ │  │
│  │  config.js  (빈 값 · 키 없음)  — 카카오 JS 키 / 프록시 주소 자리만 존재   │  │
│  │  localStorage: ddalkak_travel_v2_state  (Phase 1 저장소)                 │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│                          │                          │                         │
│                  (선택) 카카오맵 JS SDK        (Phase 1) 외부 링크 새 창       │
│                          ▼                          ▼                         │
│                 dapi.kakao.com              네이버 지도 / 카카오맵 / 구글 지도   │
│                                             네이버 검색(리뷰·예약처)           │
└──────────────────────────────────────────────────────────────────────────────┘
                                  │ (Phase 2) HTTPS · JSON
                                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 서버리스 프록시 (Vercel Functions · Edge/Node)                 │
│  /api/tourapi/*     TourAPI 호출 + 캐시 + 응답 정규화    [TOURAPI_KEY]        │
│  /api/weather/*     기상청 단기예보 호출 + 단기 캐시     [KMA_API_KEY]         │
│  /api/llm/*         LLM 일정 조정·검증 + 비용 상한       [LLM_API_KEY]        │
│  /api/places/verify  TourAPI+카카오 교차 확인 결과 정규화                       │
│  · 서비스 키는 Vercel Project Environment Variables 에만 저장 (Git 커밋 금지)   │
│  · IP/Origin 허용 목록 · 레이트 리밋 · 응답 TTL 캐시(관광정보 24h, 날씨 30~60분)  │
└───────────────┬──────────────────────────┬───────────────────────────────────┘
                │                          │
                ▼                          ▼
┌──────────────────────────────┐  ┌────────────────────────────────────────────┐
│ 외부 공공 API                 │  │ Supabase (Phase 2)                         │
│ · 한국관광공사 TourAPI         │  │ · Postgres: trips / trip_plans / items /   │
│ · 기상청 단기예보 (KMA)       │  │   bookings / checklist / places / api_cache│
│ · 카카오 로컬 REST (선택)      │  │ · Auth (이메일·OAuth)                      │
│                               │  │ · Row Level Security (사용자별 접근 제한)   │
│                               │  │ · (대안) Firebase Auth + Firestore         │
└──────────────────────────────┘  └────────────────────────────────────────────┘
              ▲
              │ (빌드·배포)
┌─────────────┴────────────────────────────────────────────────────────────────┐
│ 정적 호스팅: Vercel (권장) / GitHub Pages / Cloudflare Pages / Netlify         │
│ · HTTPS 자동 · 도메인 등록 · GitHub 푸시 시 자동 배포                            │
└──────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼ (Phase 11)
┌──────────────────────────────────────────────────────────────────────────────┐
│ Android 앱 확장                                                               │
│  · 1순위 TWA (Trusted Web Activity): 같은 PWA URL을 WebView 없이 크롬 엔진으로  │
│    전체 화면 실행. manifest + assetlinks.json(Digital Asset Links)만 필요.     │
│  · 2순위 Capacitor: @capacitor/core + WebView 번들. 네이티브 기능(푸시·카메라·    │
│    위치·공유 시트)이 필요할 때.                                               │
│  · 3순위 (선택) React Native/Flutter 재작성 — Phase 1~10의 API·DB 스키마를 그대로 │
│    재사용.                                                                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 레이어별 역할

### 3.1 프론트엔드 (PWA · 정적 SPA)

| 모듈 | 책임 | Phase 2 변경점 |
|---|---|---|
| `js/app.js` | 단일 상태 트리, 화면 라우팅(홈/만들기/상세/경비/예약/나의여행/가이드), 이벤트 위임, 토스트, 공유, 서비스워커 등록 | 서버 저장 호출 추가, 로그인 상태 반영 |
| `js/ui/components.js` | HTML 문자열 렌더러(카드·점수바·타임라인·바텀시트·SVG 지도) | 카카오맵 컨테이너는 이미 존재, 실제 지도 분기만 어댑터가 담당 |
| `js/data/sampleData.js` | 5개 지역(제주·부산·경주·여수·강릉) 샘플 장소 127곳, 콘셉트 3종 정의 | 서버에서 받은 실데이터로 대체(같은 스키마) |
| `js/services/dataProvider.js` | 지역 별칭 해석, 출처 배지, 교체 후보, 연결 상태 대시보드 | TourAPI/카카오 응답을 같은 Place 형태로 정규화 |
| `js/services/planner.js` | 콘셉트·강도·취향 기반 일정 조립, Haversine(×1.28) 동선, 소요시간·비용·피로도 재계산, 비 오는 날 대체, 장소 교체 | LLM 조정 결과를 후처리·검증 |
| `js/services/scoring.js` | 100점 7항목 점수(예산·밀도·동선·콘셉트·검증·날씨·예약) | 검증 항목이 실데이터 비율로 실제 점수화 |
| `js/services/links.js` | 네이버 지도·카카오맵·길찾기(카카오 from/to 또는 구글 지도)·리뷰 검색·예약처 검색 링크 | 제휴·딥링크로 교체 가능 |
| `js/services/storage.js` | localStorage 스키마(v2) 읽기/쓰기/삭제 | Supabase 동기화 미러로 확장 |
| `js/services/mapAdapter.js` | 카카오맵 JS SDK 동적 로드·마커·폴리라인 렌더 | 그대로 사용 |
| `sw.js` | 앱 셸 오프라인 캐시(network-first + cache fallback) | API GET은 stale-while-revalidate 캐시 추가 |

### 3.2 데이터 흐름 (Phase 1)

```
사용자 입력(만들기)
   │  input {origin, destination, dates, adults, children, budget, companion, transport, styles, lodgingStyle, foodPref, pace, special}
   ▼
dataProvider.resolveRegionKey(destination)
   ├─ 제주/부산/경주/여수/강릉 → planner.createTripFromInput → buildSamplePlan × 3 콘셉트
   └─ 그 외 지역               → buildTemplatePlan × 3 콘셉트 (dataSource: 'placeholder', "정보 확인 필요")
   ▼
recalculatePlan(plan, trip)
   · 일정표 시간 배치(슬롯 최소 시각 + 이동시간)
   · Haversine 거리 × 도로계수 1.28 ÷ 42km/h → 이동시간(5분 단위)
   · 비용: 숙소(1박×객실 수) + 식비/카페/입장료/체험(1인×인원) + 교통(수단별 추정) + 기타 8%
   · 점수: scoring.scorePlan → 7항목 합계(100점)
   ▼
화면 렌더(plans → detail → budget/bookings) ── 사용자 조작 → 재계산 + (저장된 여행이면) localStorage 즉시 반영
```

### 3.3 서버리스 프록시 (Phase 2)

- Vercel Functions(Node 또는 Edge)로 `/api/*` 경로를 만들고, 각 함수는 환경변수의 키로 외부 API를 대신 호출합니다.
- 응답은 정규화(canonical Place/Trip 형태) 후 반환하고, 같은 쿼리는 CDN/메모리 캐시(TTL)로 호출 한도를 아낍니다.
- 키를 프론트엔드로 내려보내지 않는다는 것이 핵심입니다. 브라우저는 "어떤 API의 주소"만 알고, 인증은 프록시가 합니다.
- CORS는 배포 도메인만 허용하고, Origin 검증·간단한 레이트 리밋을 둡니다.

```
POST/GET  /api/tourapi/search?keyword=...&areaCode=...&contentTypeId=...
          → TourAPI korService2 응답 → { places: [ {id, name, category, lat, lng, address, tel, image, dataSource:'tourapi', ...} ] }
GET       /api/weather/forecast?lat=..&lng=..&date=..
          → 기상청 단기예보(격자 nx, ny 변환 포함) → { forecast: [ {date, hour, sky, pty, pop, temp} ] }
POST      /api/llm/itinerary   { trip, candidates[] } → LLM이 고른 순서·이유(JSON Schema 강제)
POST      /api/places/verify   { placeIds[] } → TourAPI·카카오 교차 결과 → { verified: true/false, dataSource:'llm_verified' }
```

### 3.4 데이터베이스 (Phase 2)

- **Supabase Postgres**를 1순위로 제안합니다(무료 티어, Auth·RLS 포함, SQL 그대로 이식 가능). Firebase는 대안으로 병기합니다.
- Phase 1의 localStorage 객체 구조를 거의 그대로 `trips / trip_plans / itinerary_items / checklist_items`로 분해해 옮깁니다.
- 모든 장소성 테이블은 `data_source` 컬럼(`sample` · `tourapi` · `kakao` · `llm_verified` · `user_entered`)을 가집니다. 상세 스키마는 `03-database-schema.md`.

### 3.5 외부 API 연동 방식

| 기능 | Phase 1 | Phase 2 연동처 | 비고 |
|---|---|---|---|
| 장소 검색·정보 | 로컬 샘플 127곳(5개 지역) | TourAPI korService2 (프록시) + 카카오 로컬 보강 | 키는 프록시 환경변수 |
| 지도 | SVG 상대좌표 동선 미리보기 | 카카오맵 JS SDK(config.js의 JS 키 + 도메인 등록) | JS 키는 도메인 제한용 공개 키 |
| 날씨 대응 | 수동 "비 오는 날 실내 보기" 토글 | 기상청 단기예보(프록시) → 강수 확률에 따라 자동 대체 | 실패 시 수동 토글 유지 |
| 일정 조정 | 규칙 기반 플래너 | LLM(프록시) — 특별 조건·취향 반영, 후보 재정렬 | 호출 상한·캐시 필수 |
| 리뷰·예약 | 외부 검색 링크(네이버/카카오) | 그대로 + (선택) 네이버 지역검색/제휴 링크 | 약관 확인 후 연동 |
| 저장·공유 | localStorage | Supabase trips/RLS + 공유 링크 | 기기 간 동기화 |

---

## 4. 보안 설계 (API 키·개인정보)

### 4.1 키 분류

| 키 | 비밀 여부 | 위치 | 보호 수단 |
|---|---|---|---|
| 카카오맵 JavaScript 키 | 공개용(도메인 제한) | `config.js` (비어 있음) | developers.kakao.com > 플랫폼 > Web > **사이트 도메인 등록** |
| TourAPI 서비스키 | **비밀** | Vercel 환경변수 `TOURAPI_KEY` | 프록시 밖으로 내보내지 않음 · Git 커밋 금지 |
| 기상청 인증키 | **비밀** | Vercel 환경변수 `KMA_API_KEY` | 동일 |
| LLM API 키 | **비밀** | Vercel 환경변수 `LLM_API_KEY` | 동일 + 월 지출 상한 |
| Supabase anon 키 | 공개 가능(RLS 전제) | `config.js` (비어 있음) | 테이블 전부 RLS 활성화, service_role 키는 서버에만 |
| Supabase service_role 키 | **비밀** | Vercel 환경변수 | 절대 브라우저 금지 |

- `config.js`는 Phase 1에서 **모든 값이 빈 문자열**이며, `config.example.js`와 함께 저장소에 포함됩니다.
- 소스 코드·문서·스크린샷에 실제 키를 하드코딩하지 않습니다. 키가 실수로 커밋되면 즉시 재발급합니다.
- `.env` 파일은 `.gitignore`에 추가하고, Vercel 대시보드에서만 값을 넣습니다.

### 4.2 개인정보·외부 노출 최소화

- Phase 1은 계정이 없고, 모든 저장은 기기의 localStorage에만 있습니다. 서버로 아무것도 전송하지 않습니다.
- 외부 링크(네이버/카카오 지도, 검색)는 사용자가 누를 때만 새 창으로 열립니다.
- 공유 텍스트에는 사용자가 입력한 여행 조건과 일정만 포함되며, 전화번호·계정 등은 넣지 않습니다.
- Phase 2에서 Supabase를 붙일 때는 이메일 최소 수집, RLS로 본인 행만 접근, 공유는 읽기 전용 토큰 링크로 설계합니다.

---

## 5. PWA · 오프라인

- `manifest.webmanifest`: 이름·아이콘(192/512)·테마색 `#121A2B`·`standalone`·바로가기(`#create`).
- `sw.js`: 앱 셸(HTML/CSS/JS/이미지)을 설치 시 캐시하고, 요청 시 **network-first → 캐시 fallback**으로 항상 최신 파일을 우선합니다. 같은 출처 GET만 가로채며 외부 도메인 요청은 건드리지 않습니다.
- HTTPS(또는 localhost)에서만 서비스 워커가 등록됩니다. 설치 배너·홈 화면 추가는 브라우저 기본 UI를 그대로 사용합니다.

## 6. Android 확장 구조

| 방식 | 장점 | 단점 | 필요한 작업 |
|---|---|---|---|
| **TWA (권장 1순위)** | 웹 코드 100% 재사용, Play 스토어 배포 가능, 주소창 없는 전체 화면 | 네이티브 기능 제한(푸시는 별도) | `manifest` 보강, `assetlinks.json`(SHA-256 지문) 호스팅, Bubblewrap 또는 PWABuilder로 AAB 생성 |
| **Capacitor (2순위)** | 네이티브 플러그인(푸시·카메라·공유·위치·로컬 알림) | WebView 번들 크기, 업데이트 시 스토어 심사 | `@capacitor/core` + `@capacitor/cli`로 `www/` 번들, 플러그인 연결 |
| 네이티브 재작성 | 최고 성능 | 중복 개발 | Phase 1~10 API·DB 계약을 그대로 사용 |

- 공통 전제: 모든 자산을 상대 경로(`./assets/...`)로 참조, 외부 CDN 없음, `fetch`는 same-origin API만 → TWA/Capacitor 양쪽에서 수정 없이 동작.
- 딥링크: `#create` 해시 진입 지원(manifest shortcuts). Capacitor에서는 앱 링크로 확장 가능.

## 7. Phase 1에서 의도적으로 하지 않은 것

| 항목 | 이유 | 대안(지금 동작) |
|---|---|---|
| TourAPI 실데이터 | 키는 서버리스 프록시 뒤에만 둬야 함. 프록시 미배포 | 5개 지역 샘플 + 그 외 지역 템플릿 슬롯("정보 확인 필요") |
| 카카오맵 실제 지도 | JS 키·도메인 등록 필요 | SVG 상대좌표 동선 미리보기(실제 위·경도 투영) + 어댑터 코드 준비 |
| 기상청 자동 날씨 | 프록시·키 필요 | "비 오는 날 실내 보기" 수동 미리보기 토글(원래 일정 복구 가능) |
| LLM 일정 조정 | 키·비용 상한 필요 | 규칙 기반 플래너, 특별 조건은 요약·공유 텍스트에 보관 |
| Supabase 동기화 | 프로젝트·스키마 미배포 | localStorage 영구 저장(새로고침·재방문 유지) |
