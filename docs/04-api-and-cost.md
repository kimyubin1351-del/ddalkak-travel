# 04. API 목록 · 예상 비용 · 발급 절차 — 딸깍여행 V2.0

> ⚠️ 아래 요금·호출 한도·약관은 **작성 시점(2026-12) 공개 정보를 바탕으로 한 참고치**입니다. 각 제공처의 약관·가격은 예고 없이 바뀌므로, 실제 계약·배포 전에 공식 페이지에서 최신 조건을 확인하세요.
> 핵심 원칙: **비밀 키는 프론트엔드에 두지 않습니다.** 브라우저는 서버리스 프록시(`/api/*`)만 호출합니다.

---

## 1. API 전체 목록

| # | API | 용도 | Phase | 호출 주체 | 키 위치 |
|---|---|---|---|---|---|
| 1 | 한국관광공사 TourAPI (KorService2) | 전국 관광지·음식점·숙박·축제 실데이터 검색/상세 | Phase 2 (STEP 5) | 서버리스 프록시 | Vercel 환경변수 `TOURAPI_KEY` |
| 2 | 카카오맵 JavaScript SDK | 실제 배경지도·마커·동선 | Phase 2 (STEP 6) | 브라우저(도메인 제한 키) | `config.js` `KAKAO_JS_KEY` |
| 3 | 카카오 로컬 REST API | 주소→좌표, 장소 보강, 키워드 검색 | Phase 2 (선택) | 서버리스 프록시 | Vercel 환경변수 `KAKAO_REST_KEY` |
| 4 | 기상청 단기예보 조회 (공공데이터포털) | 여행 날짜 강수확률·기온 → 자동 실내 대체 | Phase 2 (STEP 7) | 서버리스 프록시 | Vercel 환경변수 `KMA_API_KEY` |
| 5 | LLM API (OpenAI / Anthropic / Google 중 택1) | 특별 조건 반영 일정 조정, 장소 정보 교차 검증 | Phase 2 (STEP 8) | 서버리스 프록시 | Vercel 환경변수 `LLM_API_KEY` |
| 6 | Vercel (호스팅 + Functions) | 정적 PWA 배포, `/api/*` 프록시 | Phase 2 | — | 대시보드 |
| 7 | Supabase (Postgres + Auth) | 여행 저장·동기화·공유 | Phase 2 후반 (STEP 9) | 브라우저(anon+RLS) / 프록시(service_role) | `config.js`(anon) / Vercel(service_role) |
| 8 | (대안) Firebase Auth + Firestore | Supabase 대신 | Phase 2 후반 | 브라우저(SDK) | Firebase 공개 설정 |
| 9 | (기존) 네이버/카카오 지도·검색 링크 | 외부 링크 이동(키 불필요) | Phase 1 ✅ | 브라우저 새 창 | 없음 |

---

## 2. Phase 1에서 이미 쓰는 것 (비용 0원)

| 기능 | 방식 | 비용 |
|---|---|---|
| 장소 데이터 | 앱 내장 샘플 127곳 (`sampleData.js`) | 0원 |
| 동선·거리 | Haversine 직접 계산 (도로계수 1.28, 42km/h) | 0원 |
| 지도 미리보기 | 자체 SVG (위·경도 상대 좌표 투영) | 0원 |
| 외부 링크 | 네이버 지도 검색, 카카오맵 검색, 구글 지도 길찾기, 네이버 검색(리뷰·예약처) | 0원 |
| 저장 | 브라우저 localStorage | 0원 |
| 호스팅 | GitHub Pages / Cloudflare Pages (정적 무료) / Vercel Hobby | 0원 |

> 지도/검색 링크는 각 서비스의 공개 URL을 새 창으로 여는 방식이라 API 키·요금이 필요 없습니다. 약관상 스크래핑·자동 수집은 하지 않습니다.

---

## 3. 제공처별 상세

### 3.1 한국관광공사 TourAPI — KorService2

- **제공 데이터**: 국문 관광정보(관광지·문화시설·축제·여행코스·레포츠·숙박·쇼핑·음식점), 위치기반 관광정보, 이미지, 반복정보, 공통정보, 키워드 검색, 지역기반 검색.
- **발급 절차**:
  1. 공공데이터포털(data.go.kr) 회원가입(간편인증 가능) → 로그인.
  2. "한국관광공사_국문 관광정보 서비스_GW" 검색 → **활용신청** → 활용 목적 작성(개인/상업 구분).
  3. 승인(보통 자동/수 분~1영업일) 후 **일반 인증키(Encoding/Decoding)** 확인.
  4. Vercel 프로젝트 → Settings → Environment Variables 에 `TOURAPI_KEY` 추가.
- **호출 형식(프록시에서 호출)**:
  ```
  https://apis.data.go.kr/B551011/KorService2/searchKeyword2
    ?serviceKey={TOURAPI_KEY}&_type=json&MobileOS=ETC&MobileApp=DDALKAK
    &keyword=성산일출봉&numOfRows=20&pageNo=1
  ```
  (`_type=json`으로 JSON 응답. 서비스 버전에 따라 `KorService1/2` 경로가 다를 수 있으므로 포털의 최신 활용가이드 확인.)
- **트래픽(참고)**: 개발계정 통상 **일 1,000건** 수준, 운영계정은 심의 후 대폭 확대(일 수만~십만 건). 정확한 수치는 활용신청 화면에서 확인.
- **캐시 전략**: 키워드/지역 검색 결과 24시간, 상세 정보 7일 캐시(`api_cache` 또는 CDN `s-maxage`). 같은 검색을 반복 호출하지 않도록 앱에서도 디바운스.
- **상업적 이용 주의사항**:
  - 공공데이터는 **공공누리 제1유형(출처표시)** 등 라이선스 조건을 확인해야 하며, 출처(한국관광공사)를 표기해야 합니다.
  - 제공 데이터의 정확성·최신성은 보장되지 않으므로 "영업시간·요금은 방문 전 확인" 문구를 유지합니다.
  - 이미지(`firstimage`)는 핫링크보다 Storage에 캐시하고 출처를 기록하는 것을 권장합니다.
  - 제3자 권리(인물 사진, 상표 등)가 포함될 수 있으므로 그대로 재판매·2차 가공 판매는 피합니다.
  - 포털 약관 변경 시 재확인.
- **STEP 5 구현 메모 (r3, 프록시 + 프론트 어댑터)**
  - 이 저장소에 `vercel.json`, `api/tourapi/search.js`, `api/tourapi/detail.js`가 포함되어 있습니다.
  - **연결 3단계**: ① Vercel **Settings → Environment Variables**에 `TOURAPI_KEY` 등록(값은 코드·config에 절대 넣지 않음) → ② `projects/ddalkak-travel` 루트를 Vercel에 배포 → ③ `config.js`의 `API_PROXY_BASE_URL`에 `https://<프로젝트>.vercel.app/api` 입력.
  - 프록시가 `503 TOURAPI_KEY_NOT_CONFIGURED`를 돌려주거나 실패하면 앱은 기존 샘플 5개 지역/템플릿 슬롯으로 자동 폴백합니다. 상세한 파라미터·응답·CORS는 `api/README.md` 참고.

### 3.2 카카오맵 JavaScript SDK

- **용도**: 실제 지도 위에 동선 폴리라인·번호 마커·숙소 마커 표시.
- **발급 절차**:
  1. developers.kakao.com 로그인 → **내 애플리케이션** → 애플리케이션 추가.
  2. **앱 키**에서 **JavaScript 키** 확인.
  3. **플랫폼** → Web → **사이트 도메인** 등록: `http://localhost:8080`, `https://<username>.github.io/<repo>`, Vercel 도메인 등 실제 배포 도메인 전부.
  4. `config.js`에 `KAKAO_JS_KEY: '…'`, `KAKAO_MAP_ENABLED: true` 입력.
- **보안**: JavaScript 키는 브라우저에 노출되는 것을 전제로 한 공개 키이며, **등록된 도메인에서만 동작**합니다. 도메인 제한이 핵심 보호 장치입니다. REST API 키·Admin 키는 절대 `config.js`에 넣지 않습니다.
- **비용(참고)**: 카카오맵 JS SDK는 일반적으로 무료 쿼터 내 제공(일 수십만 회 수준, 카카오 개발자 문서의 쿼터 확인). 초과 시 정책 확인.
- **실패 대처**: 코드에 이미 SDK 로드 실패 시 SVG 미리보기로 폴백하는 분기가 있습니다.

### 3.3 카카오 로컬 REST API (선택)

- **용도**: TourAPI에 없는 장소 보강, 주소→좌표 변환, 키워드 검색 품질 향상.
- **발급**: developers.kakao.com → 내 애플리케이션 → **REST API 키** (비밀 키 → 프록시 환경변수 `KAKAO_REST_KEY`).
- **비용(참고)**: 카카오 로컬 API는 무료 쿼터(일 수십만 건 수준) 후 유료 과금 정책이 있을 수 있으므로 개발자 문서 확인.
- **주의**: 응답을 그대로 재배포·저장하는 것은 약관 제한이 있을 수 있어, **장소 참조·표시 용도**로만 캐시하고 약관을 준수합니다.

### 3.4 기상청 단기예보 조회 서비스

- **용도**: 여행 날짜(최대 오늘~약 3일, 내부적으로는 단기예보 발표 시각 기준)의 강수확률(POP)·강수형태(PTY)·하늘상태(SKY)·기온으로 "비 오는 날 실내 보기"를 자동 제안.
- **발급 절차**:
  1. 공공데이터포털 → "기상청_단기예보 ((구)_동네예보) 조회서비스" 검색 → 활용신청.
  2. 인증키 확인 → Vercel 환경변수 `KMA_API_KEY`.
  3. 위·경도 → 기상청 격자 좌표(nx, ny) 변환은 표준 변환식(Lambert Conformal)을 프록시에서 구현.
- **호출 형식(프록시)**:
  ```
  https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst
    ?serviceKey={KMA_API_KEY}&dataType=JSON&numOfRows=1000&pageNo=1
    &base_date=20261226&base_time=0500&nx=55&ny=127
  ```
- **트래픽(참고)**: 개발계정 일 1,000건 수준(운영계정 확대). 캐시 TTL 30~60분, 같은 격자·발표시각은 1회만 호출.
- **주의**: 단기예보는 발표 시각(02/05/08/11/14/17/20/23시) 후 반영 지연이 있으므로 base_time 보정 로직 필요. 3일 이후 날짜는 중기예보(별도 API, 선택).

### 3.5 LLM API (일정 조정·장소 검증)

- **역할**:
  1. 사용자의 "특별 조건"(예: 부모님과 함께라 계단 적은 곳)과 콘셉트를 읽어 후보 장소 재정렬/추천 이유 작성.
  2. 장소 이름·주소·카테고리·좌표가 여러 출처에서 일치하는지 교차 확인(→ `data_source = 'llm_verified'`).
  3. 공유용 여행 요약 문구 다듬기(선택).
- **발급 절차(예시: OpenAI)**: platform.openai.com → API Keys 생성 → Vercel 환경변수 `LLM_API_KEY`. (Anthropic/Google AI Studio도 동일 패턴.)
- **보안·비용 통제**:
  - 키는 프록시에만. 앱은 `/api/llm/itinerary`만 호출.
  - 요청당 토큰 상한·월 지출 상한·사용자당 일일 호출 상한(예: 20회) 설정.
  - 동일 입력은 캐시(trip 조건 해시)로 재호출 방지.
  - 반드시 JSON 스키마 검증 후, 검증 실패 시 규칙 기반 플래너 결과를 그대로 사용(안전장치).
- **비용 추정(참고, 1회 호출당)**:
  - 입력 약 2,000토큰 + 출력 약 800토큰 기준.
  - 저가 모델(예: mini/haiku/flash 계열)은 1회 약 **1~5원**, 고품질 모델은 1회 약 **10~50원** 수준으로 볼 수 있습니다(모델·환율에 따라 변동).
  - 예: 사용자 100명 × 1일 2회 × 30일 × 5원 ≈ 월 3만 원. 상한을 두면 예측 가능합니다.

### 3.6 Vercel (호스팅 + 서버리스 프록시)

- **Hobby(무료) 플랜(참고)**: 개인·비상업 프로젝트 대상. 정적 대역폭 월 100GB 내외, 서버리스 실행 시간 한도, 함수 호출 수 제한이 있습니다. 상업적 서비스는 Pro 플랜(좌석당 월 약 $20 수준) 전환을 검토해야 합니다.
- **구성**:
  ```
  /            → 정적 PWA (index.html, js/, css/, assets/)
  /api/tourapi → TourAPI 프록시
  /api/weather → 기상청 프록시
  /api/llm     → LLM 프록시
  ```
- **환경변수**: `TOURAPI_KEY`, `KMA_API_KEY`, `KAKAO_REST_KEY`(선택), `LLM_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`(선택). Git에 커밋하지 않습니다.
- **대안**: Cloudflare Pages + Pages Functions(무료도 넉넉), Netlify Functions. 정적 부분만이라면 GitHub Pages(무료, 서버리스 기능 없음)도 가능 — 이 경우 프록시는 별도 서버 필요.

### 3.7 Supabase (Phase 2 후반)

- **Hobby(무료) 플랜(참고)**: Postgres DB 500MB, 월 이그레스 5GB, MAU(인증) 50,000 수준, 무활동 시 프로젝트 일시정지 정책이 있습니다. Pro는 월 약 $25 수준.
- **발급 절차**:
  1. supabase.com → New project (리전: 서울 ap-northeast-2 권장).
  2. Project Settings → API: **Project URL**과 **anon public key**를 `config.js`에, **service_role key**는 Vercel 환경변수에만.
  3. SQL Editor에서 `03-database-schema.md`의 DDL 실행 → RLS 정책 적용.
  4. Authentication → Providers에서 이메일(매직링크)·카카오/구글 OAuth 설정.
- **주의**: anon 키는 공개되어도 RLS가 막아 주는 것이 전제입니다. RLS를 끄거나 `service_role`을 브라우저에 넣지 마세요.

### 3.8 대안: Firebase

- Auth + Firestore로 같은 모델을 구현 가능(컬렉션 `trips/{uid}/items/{tripId}` 등). 보안 규칙(Security Rules)으로 본인 문서만 접근. Spark 무료 티어는 읽기/쓰기 일일 쿼터가 있으므로, 여행 목록 조회 횟수를 줄이는 설계(문서에 플랜 배열 포함)가 유리합니다.

---

## 4. 예상 사용량·월 비용 시나리오 (참고)

가정: 사용자 1명이 여행 1회 만들 때 → TourAPI 검색 약 6회(콘셉트별 2회) + 기상청 1~3회 + LLM 1~2회.

| 시나리오 | MAU | 월 호출(대략) | 인프라 비용 | 비고 |
|---|---|---|---|---|
| 개인·가족 사용 | 5명 이하 | TourAPI ~1,000 / 기상청 ~300 / LLM ~50 | **0원** (무료 티어) | Phase 1은 전부 0원 |
| 소규모 베타 | 100명 | TourAPI ~6,000 / 기상청 ~1,500 / LLM ~800 | Vercel 무료~$20 + Supabase 무료 + LLM 월 1~5만 원 | 운영계정 트래픽 한도 확인 |
| 공개 서비스 초기 | 1,000명 | TourAPI ~60,000 / 기상청 ~15,000 / LLM ~8,000 | Vercel Pro $20 + Supabase Pro $25 + LLM 월 10~40만 원 | 캐시로 호출 대폭 절감 가능 |
| 상업적 수익화 | 1만+ | 캐시 필수, 운영계정·유료 쿼터 | 별도 견적 | 공공데이터 재판매 아님·약관 준수 |

절감 팁:
- 프록시 응답 CDN 캐시(`s-maxage`: TourAPI 검색 86400, 날씨 1800) + `stale-while-revalidate`.
- 장소 상세는 DB에 저장 후 재사용(같은 장소 반복 조회 0회).
- LLM은 "특별 조건이 있을 때만" 호출(없으면 규칙 기반).
- 기상청은 격자+발표시각 단위 캐시.

---

## 5. API 키 보안 체크리스트

- [ ] `config.js`에는 빈 문자열만 — 실제 키 커밋 금지
- [ ] `.env`, `.env.local`은 `.gitignore`
- [ ] TourAPI / 기상청 / Kakao REST / LLM / Supabase service_role 키는 Vercel 환경변수에만
- [ ] 카카오 JS 키는 승인된 도메인만 등록
- [ ] Supabase 테이블 전부 RLS 활성화, anon 키 권한 최소화
- [ ] 프록시에서 Origin 검증·레이트 리밋·입력 검증
- [ ] LLM 월 지출·사용자 일일 호출 상한
- [ ] 키 노출 시 즉시 재발급 절차 문서화
- [ ] 외부 데이터 출처 표기(한국관광공사 등) 화면·문서에 반영

---

## 6. 각 API 연결 체크리스트 (Phase 2에서 순서대로)

1. **TourAPI**: 프록시 배포 → `/api/tourapi/search` 응답 확인 → `dataProvider`를 서버 검색으로 확장 → 템플릿 슬롯 대체.
2. **카카오맵**: JS 키 발급·도메인 등록 → `config.js` 입력 → 상세 화면 지도 카드가 SVG → 실제 지도로 전환되는지 확인.
3. **기상청**: 프록시 `/api/weather` → 여행 날짜 예보 요약 → 강수확률 50% 이상이면 "비 오는 날 실내 보기" 자동 제안(수동 토글은 유지).
4. **LLM**: 프록시 `/api/llm` → 특별 조건 반영 재정렬 → 결과 검증 후 반영.
5. **Supabase**: 프로젝트·스키마·RLS → 로그인 → localStorage 여행 이관(동기화) → 기기 간 유지 확인.
