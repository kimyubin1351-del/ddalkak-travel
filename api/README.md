# 딸깍여행 — STEP 5: `/api/tourapi` Vercel 서버리스 프록시

한국관광공사 **TourAPI(KorService2)** 를 브라우저에서 직접 부르지 않고 Vercel Serverless Function 뒤에서 호출합니다.
`TOURAPI_KEY`는 **Vercel 환경변수에만** 저장하며, 이 저장소의 코드·`config.js`·응답 어디에도 키를 넣지 않습니다.

```
projects/ddalkak-travel/
├── vercel.json                # 함수 설정 · CORS 공통 헤더
├── api/tourapi/search.js      # 검색 프록시 (searchKeyword2 / areaBasedList2 / locationBasedList2)
├── api/tourapi/detail.js      # 상세 프록시 (detailCommon2 + detailIntro2)
└── js/services/dataProvider.js# fetchRegionPlacesRemote / fetchPlaceDetailRemote 어댑터 (+ 샘플 폴백)
```

---

## 연결 3단계 (환경변수 1개 → 주소 1줄)

1. **Vercel 환경변수 등록**
   - Vercel 프로젝트 → **Settings → Environment Variables** → `TOURAPI_KEY` 추가.
   - 값: 공공데이터포털(data.go.kr)의 "한국관광공사_국문 관광정보 서비스_GW" **일반 인증키**
     (Encoding 키의 `%` 포함 값, Decoding 키 모두 그대로 동작합니다). Production/Preview 원하는 환경 체크.
   - ⚠️ 이 값을 코드·`config.js`·`api/README.md` 등 저장소에 절대 쓰지 마세요.
2. **Vercel에 이 폴더 배포**
   - `projects/ddalkak-travel` 루트를 Vercel 프로젝트로 연결(정적 PWA + `/api/tourapi/*` 함수가 함께 배포됩니다).
   - 배포 확인: `https://<프로젝트>.vercel.app/api/tourapi/search?region=제주` → 200 JSON.
   - 아직 `TOURAPI_KEY`가 없으면 **503 `{ "error": "TOURAPI_KEY_NOT_CONFIGURED" }`** 이 정직하게 돌아옵니다(캐시 안 됨).
3. **`config.js`에 프록시 주소 입력**
   ```js
   API_PROXY_BASE_URL: 'https://<프로젝트>.vercel.app/api',
   ```
   - 비어 있으면 앱은 지금처럼 **샘플 5개 지역 + 템플릿 슬롯**으로 동작합니다.
   - 입력하면 다음 여행 생성 때 `fetchRegionPlacesRemote('제주')`가 프록시를 먼저 시도하고,
     503·네트워크 실패·빈 결과면 기존 샘플/템플릿으로 **자동 폴백**합니다(토스트로 안내).
   - 가이드 탭의 TourAPI 카드가 `미연동` → `프록시 설정됨`으로 바뀝니다.

---

## 엔드포인트

### 1) `GET /api/tourapi/search`

| 파라미터 | 설명 |
|---|---|
| `keyword` | 있으면 **searchKeyword2** 사용 (예: `제주`, `성산일출봉`) |
| `mapX` · `mapY` | (`keyword` 없고) 있으면 **locationBasedList2** 사용. `radius`(m, 기본 3000) 선택 |
| `areaCode` 또는 `region` | 둘 다 없으면 **areaBasedList2** 사용. `region=제주`는 내부에서 areaCode=39로 변환 |
| `sigunguCode`, `contentTypeId`, `arrange` | 선택 (TourAPI 규격 그대로 전달) |
| `numOfRows` | 1~100, 기본 24 |
| `pageNo` | 기본 1 |

**성공 200** — `Cache-Control: public, s-maxage=86400, stale-while-revalidate=3600`

```json
{
  "source": "tourapi",
  "endpoint": "searchKeyword2",
  "region": "제주",
  "pageNo": 1, "numOfRows": 24, "totalCount": 123, "itemCount": 24,
  "fetchedAt": "2026-12-20T08:30:00.000Z",
  "items": [
    {
      "dataSource": "tourapi",
      "id": "tourapi-126508",
      "contentId": "126508",
      "contentTypeId": 12,
      "name": "성산일출봉",
      "category": "관광지",
      "lat": 33.4581, "lng": 126.9428,
      "address": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
      "tel": "", "image": "https://...",
      "isIndoor": null
    }
  ]
}
```

- `category`는 앱 표준 분류(관광지·체험·숙소·음식점·카페)로 변환합니다(음식점 제목에 카페·커피 등이 있으면 카페).
- `isIndoor`는 TourAPI에 없는 필드라, contentTypeId로 명확히 추정되는 경우(14 문화시설·32 숙박·39 음식점)만 `true`,
  나머지(관광지·레포츠·축제 등)는 **추정 불가 `null`** 로 돌려줍니다.
- **오류(모두 `Cache-Control: no-store`)**
  - `503 { "error": "TOURAPI_KEY_NOT_CONFIGURED" }` — 환경변수 미설정
  - `400 { "error": "QUERY_REQUIRED" }` — keyword·areaCode·mapX/mapY 모두 없음
  - `502 { "error": "TOURAPI_HTTP_ERROR" | "TOURAPI_UPSTREAM_ERROR" | "TOURAPI_FETCH_FAILED" }`
  - `504 { "error": "TOURAPI_TIMEOUT" }` (업스트림 8초 제한)
  - `405 { "error": "METHOD_NOT_ALLOWED" }`

### 2) `GET /api/tourapi/detail?contentId=...&contentTypeId=...`

- `detailCommon2`(공통: 주소·좌표·홈페이지·개요·대표이미지) + `detailIntro2`(유형별: 운영시간·휴무일·입장료·주차·문의·예약·대표메뉴·행사기간)를 정규화합니다.
- `contentTypeId`를 생략하면 `detailCommon2`의 `contenttypeid`로 자동 보완합니다.
- **성공 200** — `Cache-Control: public, s-maxage=604800, stale-while-revalidate=86400`

```json
{
  "source": "tourapi",
  "contentId": "126508",
  "contentTypeId": 12,
  "common": { "title": "성산일출봉", "homepage": "", "homepageUrl": "", "address": "...", "overview": "...", "lat": 33.4581, "lng": 126.9428 },
  "intro": { "hours": "09:00~18:00", "restDate": "연중무휴", "admission": "", "parking": "있음", "infoCenter": "...", "raw": { } },
  "hours": "09:00~18:00",
  "restDate": "연중무휴",
  "admission": "", "parking": "있음", "infoCenter": "", "reservation": "", "firstMenu": "", "eventPeriod": "",
  "homepage": "", "homepageUrl": "",
  "fetchedAt": "..."
}
```

- `503 / 400 / 404 / 502 / 504 / 405`는 search와 동일한 형식이며 캐시하지 않습니다.

---

## CORS

허용 Origin만 `Access-Control-Allow-Origin`으로 되돌려 줍니다(`Vary: Origin`).

- `https://kimyubin1351-del.github.io` (GitHub Pages)
- `https://*.vercel.app` (Vercel 배포·프리뷰)
- `http://localhost:<port>`, `http://127.0.0.1:<port>`

`OPTIONS` 프리플라이트는 `204`로 응답합니다. 다른 도메인을 쓰려면 `api/tourapi/search.js`·`detail.js`의
`ALLOWED_ORIGIN_PATTERNS`에 추가하세요.

## 캐시 헤더 정리

| 응답 | Cache-Control |
|---|---|
| search 200 | `public, s-maxage=86400, stale-while-revalidate=3600` |
| detail 200 | `public, s-maxage=604800, stale-while-revalidate=86400` |
| 503(키 미설정)·4xx·5xx | `no-store` |

> `vercel.json`에는 CORS 공통 헤더/함수 설정만 두고, `Cache-Control`은 상태코드에 따라 달라져야 하므로
> 각 핸들러에서 응답별로 설정합니다. (503이 CDN에 캐시되면 키 등록 후에도 한동안 503이 보이는 문제를 막기 위함)

## 프론트엔드 어댑터 (`js/services/dataProvider.js`)

- `fetchRegionPlacesRemote(regionName)` → `{ ok, configured, status?, error?, places, fallback }`
  - `places`는 `dataSource: 'tourapi'`, `id: 'tourapi-<contentId>'`인 플래너용 장소 객체입니다.
  - 성공하면 해당 지역의 `getRegionPlaces()`가 실데이터를 돌려주고, `planner.buildSamplePlan`이 그대로 일정을 만듭니다.
  - `API_PROXY_BASE_URL`이 비었거나 503/오류/빈 결과면 `places: []` + `fallback: 'sample'`(5개 지역 외는 `'template'`)이고 기존 데이터가 유지됩니다.
- `fetchPlaceDetailRemote(place)` → 상세를 받아 해당 장소의 `tourDetail`(운영시간·휴무일·이용요금·주차·홈페이지 등)에 병합합니다.
- `clearRemotePlaces()`, `getRemoteStatus()`, `isProxyConfigured()`로 상태를 제어·확인합니다.

## 로컬 테스트 (키 없이)

```bash
# 1) 문법 검사 (Node가 있다면)
node --check api/tourapi/search.js && node --check api/tourapi/detail.js

# 2) 키 미설정 503 정직 응답 확인 (Vercel CLI 없이 핸들러 직접 실행)
node -e "
  const h = require('./api/tourapi/search.js');
  h({ method: 'GET', url: '/api/tourapi/search?region=제주', headers: { origin: 'https://kimyubin1351-del.github.io' } },
    { setHeader(){}, end(b){ console.log('body:', b); } });
"
# → {"error":"TOURAPI_KEY_NOT_CONFIGURED", ...}
```

실제 TourAPI 호출은 `TOURAPI_KEY`를 Vercel 환경변수에 넣은 뒤 배포 환경에서 확인하세요.
