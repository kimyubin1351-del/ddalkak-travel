# 03. 데이터베이스 설계 — 딸깍여행 V2.0

> 대상 DB: **Supabase (PostgreSQL 15+)** · 대안: Firebase Firestore
> Phase 1은 브라우저 `localStorage`에 같은 구조를 JSON으로 저장하고, Phase 2에서 아래 스키마로 그대로 이관합니다.

---

## 1. 데이터 출처(`data_source`) 원칙

모든 장소성 데이터에는 `data_source` 컬럼이 있고, 값에 따라 UI 배지와 신뢰도 점수가 달라집니다.

| 값 | 의미 | UI 배지 | 점수("장소 데이터 검증") | 생성 주체 |
|---|---|---|---|---|
| `sample` | Phase 1 로컬 샘플 데이터 (가격·영업정보 예시) | **샘플 데이터** | 0점 (검증 미완료) | 앱 내장 (`sampleData.js`) |
| `tourapi` | 한국관광공사 TourAPI 실데이터 | TourAPI·카카오 실데이터 | 만점 비율 반영 | 서버리스 프록시 수집 |
| `kakao` | 카카오 로컬/지도로 확인한 장소 | TourAPI·카카오 실데이터 | 반영 | 프록시 수집 |
| `llm_verified` | LLM이 이름·주소·좌표를 교차 확인한 데이터 | LLM 교차 확인 | 반영 | 프록시 LLM 검증 |
| `user_entered` | 사용자가 직접 추가한 장소 | 사용자 입력 | 반영 | 사용자 |
| `placeholder` | TourAPI 연동 전 템플릿 슬롯 (실제 장소 아님) | **정보 확인 필요** | 0점 | 플래너 (`dataSource: 'placeholder'`, `needs_check = true`) |

원칙:
- 한 장소의 사실 필드(이름·주소·좌표)는 하나의 1차 출처를 `data_source`로 가지며, 보강 출처는 `source_refs` JSONB에 기록합니다.
- `sample`·`placeholder`는 절대 실데이터처럼 표시하지 않습니다(`verified = false`).
- 사용자가 입력한 값은 다른 출처로 덮어쓰지 않고 `user_entered`로 보존합니다.

---

## 2. ER 다이어그램

```
┌─────────────┐       ┌──────────────┐       ┌───────────────┐
│  regions    │ 1   N │   places     │ 1   N │ place_images  │
│  (지역)      ├──────▶│  (장소)       ├──────▶│ (이미지)       │
└──────┬──────┘       └──────┬───────┘       └───────────────┘
       │                     │ 1
       │                     │ N
       │              ┌──────▼──────────────┐
       │              │ itinerary_items     │  (일정 항목 = 장소 참조)
       │              └──────┬──────────────┘
       │                     │ N
       │ 0..1         ┌──────▼──────────────┐ 1     N  ┌──────────────┐
┌──────▼──────┐  1  N │   trip_days         ├──────────▶│ trip_plans   │
│   trips     ├──────▶└─────────────────────┘           └──────┬───────┘
│  (여행)      │                                               │ 1   N
│  user_id    │ 1   N ┌──────────────┐                 ┌──────▼───────┐
├─────────────┤──────▶│ bookings     │                 │trip_summaries│ (선택·집계 캐시)
│             │       └──────────────┘                 └──────────────┘
│             │ 1   N ┌────────────────┐
│             ├──────▶│ checklist_items│
└─────────────┘       └────────────────┘

┌──────────────┐      ┌──────────────┐      ┌───────────────┐
│ api_cache    │      │ profiles     │      │ share_links   │
│(외부 API 캐시)│      │(Auth 프로필)  │      │(읽기 전용 공유)│
└──────────────┘      └──────────────┘      └───────────────┘
```

---

## 3. 열거형·공통 규칙

```sql
-- 출처
create type data_source as enum ('sample','tourapi','kakao','llm_verified','user_entered','placeholder');

-- 장소 분류
create type place_category as enum ('숙소','음식점','관광지','카페','체험');

-- 일정 슬롯
create type itinerary_slot as enum ('morning','lunch','afternoon','cafe','dinner','night','stay');

-- 콘셉트
create type travel_concept as enum ('healing','gourmet','activity');

-- 이동 수단
create type transport_mode as enum ('car','rental','transit','walk');

-- 여행 강도
create type pace_mode as enum ('auto','relaxed','balanced','packed');

-- 공통: id uuid default gen_random_uuid(), created_at timestamptz default now(), updated_at timestamptz default now()
```

공통 규칙:
- 좌표는 `lat double precision`, `lng double precision` (WGS84). 템플릿 슬롯은 `NULL` 허용.
- 금액은 원 단위 정수(`integer` 또는 `bigint`), 통화 컬럼은 Phase 1에서 `KRW` 고정.
- `updated_at`은 트리거 `set_updated_at()`로 자동 갱신.
- 모든 사용자 테이블은 **RLS(Row Level Security)** 활성화: 본인 `auth.uid()` 행만 읽고 씁니다.

---

## 4. 테이블 정의

### 4.1 `regions` — 지역 마스터

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `key` | text | PK | `jeju`, `busan`, `gyeongju`, `yeosu`, `gangneung`… |
| `name` | text | NOT NULL | 제주, 부산… |
| `english` | text | | JEJU ISLAND… |
| `tagline` | text | | 한 줄 소개 |
| `keywords` | text[] | | ['오션뷰','화산섬','미식'] |
| `image_path` | text | | `assets/hero.png` 등 |
| `center_lat` | double precision | | 지역 중심 위도 |
| `center_lng` | double precision | | 지역 중심 경도 |
| `tour_area_code` | text | | TourAPI `areaCode` (제주 39, 부산 6, 경주 35, 여수 38, 강릉 32 — TourAPI 코드 문서 확인) |
| `is_sample_ready` | boolean | default false | Phase 1 샘플 장소 보유 여부 |
| `created_at` / `updated_at` | timestamptz | | |

인덱스: `create index on regions (name);`

### 4.2 `places` — 장소

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `id` | uuid | PK | |
| `region_key` | text | FK → regions(key) | `custom` 허용(사용자 입력) |
| `external_id` | text | | TourAPI `contentid`, 카카오 `id` 등 |
| `name` | text | NOT NULL | 장소명 (`(샘플)` 접미사는 Phase 1 표기용) |
| `category` | place_category | NOT NULL | 숙소/음식점/관광지/카페/체험 |
| `tag` | text | | 숙소 태그: 프리미엄/부티크/가성비 |
| `slots` | itinerary_slot[] | NOT NULL | 갈 수 있는 시간대 (morning/lunch/…) |
| `lat` / `lng` | double precision | | 템플릿은 NULL |
| `address` | text | | 도로명/지번 주소 |
| `description` | text | | 설명 |
| `duration_min` | integer | default 60 | 권장 체류(분) |
| `price` | integer | default 0 | 숙소=1박 1객실, 그 외=1인 기준(관광지=입장료) |
| `price_unit` | text | | `perNight` \| `perPerson` |
| `price_note` | text | | 가격 기준 설명 |
| `indoor` | boolean | default false | 실내 여부(비 오는 날 대체 판단) |
| `booking_required` | boolean | default false | 예약 필요 여부 |
| `booking_note` | text | | 예약 참고 문구 |
| `tags` | text[] | | ['한식','해산물'] |
| `concept_healing` | smallint | 0~5 | 콘셉트 가중치 |
| `concept_gourmet` | smallint | 0~5 | |
| `concept_activity` | smallint | 0~5 | |
| `rainy_alternative_id` | uuid | FK → places(id) | 실내 대체 후보(템플릿/수동 지정 시) |
| `rating` | numeric(2,1) | | 실데이터 연동 후 |
| `opening_hours` | jsonb | | 실데이터 연동 후 (요일·시간) |
| `tel` | text | | |
| `source_query` | text | | 외부 검색용 이름+지역 |
| **`data_source`** | data_source | NOT NULL default 'tourapi' | 출처 |
| `source_refs` | jsonb | default '{}' | 보강 출처 {kakao_id, tourapi_contentid, llm_check:{…}} |
| `verified` | boolean | default false | 사실 검증 완료 여부 |
| `needs_check` | boolean | default false | `placeholder` 표시 |
| `is_active` | boolean | default true | |
| `created_at` / `updated_at` | timestamptz | | |

인덱스:
```sql
create index places_region_cat_idx on places (region_key, category) where is_active;
create index places_data_source_idx on places (data_source);
create index places_slots_gin_idx on places using gin (slots);
create index places_tags_gin_idx on places using gin (tags);
create unique index places_external_uidx on places (data_source, external_id) where external_id is not null;
create index places_geo_idx on places (lat, lng); -- 필요 시 PostGIS geography로 업그레이드
```

### 4.3 `place_images`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `place_id` | uuid FK → places | |
| `url` | text NOT NULL | TourAPI `firstimage` 또는 Supabase Storage URL |
| `alt` | text | 대체 텍스트 |
| `is_main` | boolean default false | 대표 이미지 |
| `license` | text | 출처 라이선스(공공누리 유형 등) |
| `created_at` | timestamptz | |

인덱스: `create index place_images_place_idx on place_images (place_id);`

> ⚠️ TourAPI 이미지는 **공공누리 제1유형(출처표시)** 조건을 확인하고, 상업적 서비스에서의 이용 조건을 문서(`04-api-and-cost.md`)대로 지켜야 합니다. 외부 핫링크 대신 Storage에 캐시하는 것을 권장합니다.

### 4.4 `trips` — 여행

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| `id` | uuid | PK | Phase 1은 `trip-…` 문자열 id |
| `user_id` | uuid | FK → auth.users(id) | 소유자 (RLS 기준) |
| `title` | text | | 표시용 제목 (없으면 목적지로 생성) |
| `origin` | text | | 출발 지역 (예: 목포) |
| `destination` | text | NOT NULL | 사용자가 입력한 목적지 원문 |
| `region_key` | text | FK → regions(key) nullable | 샘플/실데이터 지역 매칭 시 |
| `is_sample_region` | boolean | default false | Phase 1 샘플 지역 여부 |
| `start_date` | date | NOT NULL | 출발일 |
| `end_date` | date | NOT NULL | 귀가일 (CHECK end_date >= start_date) |
| `days` | smallint | NOT NULL | `end_date - start_date + 1` (최대 10) |
| `nights` | smallint | NOT NULL | `days - 1` |
| `adults` | smallint | NOT NULL default 1 | 1~9 |
| `children` | smallint | NOT NULL default 0 | 0~6 |
| `budget` | integer | NOT NULL default 0 | 총 예산(원) |
| `companion` | text | | 혼자/커플/친구/가족·아이/부모님 |
| `transport` | transport_mode | default 'car' | 자가용/렌터카/대중교통/도보+택시 |
| `styles` | text[] | default '{}' | 휴식/미식/액티비티/사진/쇼핑/문화 |
| `lodging_style` | text | default 'any' | any/프리미엄/부티크/가성비 |
| `food_pref` | text[] | default '{아무거나}' | 한식/해산물/채식/양식/아무거나 |
| `pace` | pace_mode | default 'auto' | 여행 강도 |
| `special` | text | | 특별 조건 메모 |
| `selected_plan_id` | uuid | | 현재 보고 있는 플랜 |
| `data_version` | smallint | default 1 | localStorage → DB 이관 버전 |
| `created_at` / `updated_at` | timestamptz | | |

인덱스: `create index trips_user_updated_idx on trips (user_id, updated_at desc);`

### 4.5 `trip_plans` — 3가지 콘셉트 플랜

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | Phase 1 `plan-healing` 등 |
| `trip_id` | uuid FK → trips ON DELETE CASCADE | |
| `concept` | travel_concept | healing/gourmet/activity |
| `name` | text | 예: 제주 힐링 프리미엄 2박 3일 |
| `data_mode` | text | `sample` \| `template` \| `live` |
| `lodging_place_id` | uuid FK → places nullable | |
| `is_rainy_preview` | boolean default false | 비 오는 날 모드 상태 |
| `total_cost` | integer | 계산 캐시(예상 총액) |
| `per_person_cost` | integer | |
| `total_distance_km` | numeric(7,1) | |
| `total_travel_min` | integer | |
| `score_total` | smallint | 0~100 |
| `score_detail` | jsonb | 7항목 점수·상태·근거 |
| `computed` | jsonb | 카테고리별 합계·일차별 합계 등 계산 캐시 |
| `created_at` / `updated_at` | timestamptz | |

인덱스: `create index trip_plans_trip_idx on trip_plans (trip_id);`
제약: `unique (trip_id, concept)` — 여행당 콘셉트 3개.

### 4.6 `trip_days`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `plan_id` | uuid FK → trip_plans ON DELETE CASCADE | |
| `day_number` | smallint | 1..N |
| `trip_date` | date | 해당 날짜 |
| `created_at` | timestamptz | |

제약/인덱스: `unique (plan_id, day_number)`, `create index trip_days_plan_idx on trip_days (plan_id);`

### 4.7 `itinerary_items` — 일정 항목

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | Phase 1 `it-1-0` |
| `day_id` | uuid FK → trip_days ON DELETE CASCADE | |
| `seq` | smallint | 시간순 정렬 |
| `slot` | itinerary_slot | morning/lunch/afternoon/cafe/dinner/night/stay |
| `place_id` | uuid FK → places | |
| `original_place_id` | uuid FK → places nullable | 비 오는 날 대체 전 원래 장소 |
| `rainy_replaced` | boolean default false | 실내 대체 여부 |
| `start_time` | time | 계산된 시작 시각 |
| `duration_min` | integer | 체류(분) |
| `travel_km_from_prev` | numeric(6,1) | 직전 장소에서 이동 거리 |
| `travel_min_from_prev` | integer | 직전에서 이동 시간 |
| `cost` | integer | 항목 비용(객실/인원 반영) |
| `booked` | boolean default false | 예약 완료 여부 |
| `booking_number` | text | 예약번호 |
| `updated_at` | timestamptz | |

인덱스: `create index itinerary_items_day_seq_idx on itinerary_items (day_id, seq);`
`create index itinerary_items_place_idx on itinerary_items (place_id);`

### 4.8 `bookings` (선택 — 항목별 예약 상태를 별도 테이블로 분리할 때)

Phase 1은 `itinerary_items.booked/booking_number`에 두지만, 실서비스에서는 아래처럼 분리해 예약 이력·금액을 다룰 수 있습니다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `trip_id` | uuid FK → trips | |
| `item_id` | uuid FK → itinerary_items | |
| `place_name` | text | 스냅샷 |
| `is_required` | boolean | 예약 필요 여부 |
| `status` | text | `none` \| `booked` \| `cancelled` |
| `booking_number` | text | |
| `amount` | integer | |
| `search_url` | text | 예약처 검색 링크 |
| `booked_at` / `created_at` / `updated_at` | timestamptz | |

### 4.9 `checklist_items` — 준비물

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `trip_id` | uuid FK → trips ON DELETE CASCADE | |
| `text` | text NOT NULL | 예: 신분증 · 운전면허증 |
| `checked` | boolean default false | |
| `custom` | boolean default false | 사용자가 추가한 항목 |
| `sort_order` | smallint | |
| `created_at` / `updated_at` | timestamptz | |

인덱스: `create index checklist_items_trip_idx on checklist_items (trip_id, sort_order);`

### 4.10 `api_cache` — 외부 API 응답 캐시 (프록시용)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `cache_key` | text PK | 예: `tourapi:search:제주:관광지:page1` |
| `source` | text | tourapi / kma / kakao / llm |
| `payload` | jsonb | 정규화 전 응답 |
| `expires_at` | timestamptz | 관광정보 24h, 날씨 30~60분 |
| `created_at` | timestamptz | |

### 4.11 `profiles` · `share_links` (Phase 2 후반)

```sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz default now()
);

create table share_links (
  token text primary key default encode(gen_random_bytes(12), 'hex'),
  trip_id uuid not null references trips(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  expires_at timestamptz,
  revoked boolean default false,
  created_at timestamptz default now()
);
```

---

## 5. RLS 정책 예시 (Supabase)

```sql
alter table trips enable row level security;
alter table trip_plans enable row level security;
alter table trip_days enable row level security;
alter table itinerary_items enable row level security;
alter table checklist_items enable row level security;

create policy "trips_own_all" on trips
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "trip_plans_own_all" on trip_plans
  for all using (exists (select 1 from trips t where t.id = trip_plans.trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from trips t where t.id = trip_plans.trip_id and t.user_id = auth.uid()));

-- trip_days / itinerary_items / checklist_items 도 동일하게 상위 trips.user_id 로 확인

-- 장소는 공개 읽기(로그인 없이도 조회), 쓰기는 서버(service_role)만
alter table places enable row level security;
create policy "places_public_read" on places for select using (is_active);
```

공유 링크는 `share_links` 토큰으로 서버에서 읽기 전용 뷰를 만들고, RLS 우회는 service_role이 아닌 **security definer 함수/SQL View**로 최소화합니다.

---

## 6. Phase 1 localStorage 구조 (DB와 1:1 대응)

키: `ddalkak_travel_v2_state`

```json
{
  "version": 2,
  "lastOpenedId": "trip-…",
  "trips": [
    {
      "id": "trip-m7x1k2-ab12",
      "createdAt": "2026-12-20T06:20:00.000Z",
      "updatedAt": "2026-12-20T06:25:00.000Z",
      "savedAt": "2026-12-20T06:22:00.000Z",
      "dataVersion": 1,
      "input": {
        "origin": "목포", "destination": "제주",
        "startDate": "2026-12-26", "endDate": "2026-12-28",
        "adults": 2, "children": 0, "budget": 1500000,
        "companion": "커플", "transport": "car", "styles": ["휴식"],
        "lodgingStyle": "any", "foodPref": ["아무거나"], "pace": "auto", "special": ""
      },
      "regionKey": "jeju", "isSampleRegion": true,
      "destinationName": "제주",
      "dates": ["2026-12-26", "2026-12-27", "2026-12-28"],
      "days": 3, "nights": 2,
      "selectedPlanId": "plan-healing",
      "plans": [
        {
          "id": "plan-healing", "concept": "healing",
          "name": "제주 힐링 프리미엄 2박 3일",
          "dataMode": "sample", "regionKey": "jeju",
          "lodgingId": "jeju-stay-1",
          "isRainyPreview": false, "rainyCount": 0,
          "templatePlaces": {},
          "days": [
            {
              "day": 1, "date": "2026-12-26",
              "items": [
                { "id": "it-1-0", "slot": "morning", "placeId": "jeju-exp-4",
                  "originalPlaceId": null, "rainyReplaced": false,
                  "booked": false, "bookingNumber": "",
                  "startTime": "10:00", "durationMin": 80, "travelKm": 0, "travelMin": 0, "cost": 50000 }
              ]
            }
          ],
          "computed": { "totalCost": 1517000, "perPersonCost": 758500, "categories": {}, "daily": [], "fatigue": {}, "summary": {} },
          "score": { "total": 67, "max": 100, "grade": "좋음", "items": [ "…7개…" ] }
        }
      ],
      "checklist": [
        { "id": "chk-1", "text": "신분증 · 운전면허증", "checked": false, "custom": false }
      ]
    }
  ]
}
```

매핑 표:

| localStorage 경로 | DB 테이블.컬럼 |
|---|---|
| `trips[].input.*` | `trips` (origin, destination, start_date, …) |
| `trips[].dates / days / nights` | `trip_days` / `trips.days, nights` |
| `trips[].plans[]` | `trip_plans` (+ `computed`, `score` → `computed`, `score_detail`) |
| `plans[].days[]` | `trip_days` |
| `days[].items[]` | `itinerary_items` (startTime/durationMin/travelKm/travelMin/cost 은 계산 캐시) |
| `plans[].templatePlaces{}` | `places` 행 (`data_source='placeholder'`, `needs_check=true`) — 공유 캐시 또는 세션 한정 |
| `trips[].checklist[]` | `checklist_items` |

이관 전략: Phase 2에서 로그인 후 "이 기기의 여행을 계정에 동기화" 버튼으로 `trips[]`를 순회하며 `upsert`하고, `id`는 새 uuid로 매핑 표를 남깁니다.

---

## 7. 장소 데이터 정규화 메모 (TourAPI → places)

| TourAPI 필드 | places 컬럼 | 변환 |
|---|---|---|
| `contentid` | `external_id` | 문자열 그대로, `data_source='tourapi'` |
| `title` | `name` | |
| `contenttypeid` (12 관광지, 14 문화시설, 15 축제, 25 여행코스, 28 레포츠, 32 숙박, 38 쇼핑, 39 음식점) | `category` | 39→음식점, 32→숙소, 14/12→관광지, 28→체험, 그 외 매핑표 |
| `mapx` / `mapy` | `lng` / `lat` | TourAPI는 경도·위도 순서(주의) |
| `addr1` + `addr2` | `address` | 이어 붙이기 |
| `firstimage` | `place_images.url` | Storage 캐시 권장 |
| `tel` | `tel` | |
| `overview` | `description` | HTML 태그 제거 |
| `areacode`, `sigungucode` | `regions.key` 매칭 | 지역 마스터의 `tour_area_code` 사용 |

카카오 로컬로 보강할 때는 이름 유사도 + 150m 이내 좌표 일치를 기준으로 같은 장소로 병합하고 `source_refs.kakao_id`를 기록합니다.
