// ============================================================
// 딸깍여행 V2.0 — Phase 1 샘플 데이터
// ------------------------------------------------------------
// ⚠️ 이 파일의 모든 장소·가격·좌표·영업 가정은 "샘플 데이터(sample)"입니다.
//    실제 영업 정보와 다를 수 있으며, Phase 2에서 TourAPI / 카카오맵 연동 시
//    dataSource: 'tourapi' | 'kakao' | 'llm_verified' | 'user_entered' 로 교체됩니다.
//    - 공공 관광지(성산일출봉, 불국사 등)는 실제 명칭·대략 좌표를 사용했습니다.
//    - 숙소·음식점·카페·체험은 "(샘플)"이 붙은 예시 업체이며 실제 없는 곳일 수 있습니다.
//    - 가격은 2026년 기준 대략적인 예시 단가(원)입니다.
// ============================================================

export const DATA_SOURCE = {
  SAMPLE: 'sample',
  TOURAPI: 'tourapi',
  KAKAO: 'kakao',
  LLM_VERIFIED: 'llm_verified',
  USER_ENTERED: 'user_entered',
  PLACEHOLDER: 'placeholder' // TourAPI 연동 전 "정보 확인 필요" 템플릿 슬롯
};

export const SLOT_LABELS = {
  morning: '오전',
  lunch: '점심',
  afternoon: '오후',
  cafe: '카페 타임',
  dinner: '저녁',
  night: '밤',
  stay: '숙박'
};

export const CATEGORY_ICONS = {
  '숙소': '🛏',
  '음식점': '🍽',
  '관광지': '📷',
  '카페': '☕',
  '체험': '🎯'
};

export const CONCEPTS = {
  healing: {
    key: 'healing',
    code: 'A',
    label: '힐링 프리미엄',
    fullLabel: 'A. 힐링 프리미엄',
    tagline: '고요한 휴식과 프리미엄 스테이',
    description: '오션뷰·스파·한옥처럼 쉬어가는 숙소를 중심으로 여유롭게 움직이는 느린 일정입니다.',
    image: 'assets/healing.png',
    recommendedFor: '부모님 · 커플 · 휴식이 필요한 분',
    lodgingTag: '프리미엄',
    pace: 'relaxed'
  },
  gourmet: {
    key: 'gourmet',
    code: 'B',
    label: '로컬 미식 탐방',
    fullLabel: 'B. 로컬 미식 탐방',
    tagline: '지역의 맛과 시장을 따라가는 미식 여행',
    description: '시장 · 노포 · 로컬 식당과 카페를 중심으로 그 지역의 맛을 깊게 따라가는 일정입니다.',
    image: 'assets/gourmet.png',
    recommendedFor: '미식가 · 친구 · 커플',
    lodgingTag: '부티크',
    pace: 'balanced'
  },
  activity: {
    key: 'activity',
    code: 'C',
    label: '액티비티 어드벤처',
    fullLabel: 'C. 액티비티 어드벤처',
    tagline: '자연과 액티비티로 가득한 에너지 여행',
    description: '해안 절벽 · 케이블카 · 서핑 · 트레킹처럼 몸으로 즐기는 장소를 중심으로 알차게 도는 일정입니다.',
    image: 'assets/activity.png',
    recommendedFor: '액티브한 여행자 · 친구 · 가족',
    lodgingTag: '프리미엄',
    pace: 'packed'
  }
};

export const CONCEPT_ORDER = ['healing', 'gourmet', 'activity'];

export const REGION_ORDER = ['jeju', 'busan', 'gyeongju', 'yeosu', 'gangneung'];

export const REGIONS = {
  jeju: {
    key: 'jeju', name: '제주', english: 'JEJU ISLAND',
    tagline: '에메랄드 바다와 화산섬의 느린 하루',
    keywords: ['오션뷰', '화산섬', '미식'],
    image: 'assets/hero.png',
    center: { lat: 33.40, lng: 126.55 }
  },
  busan: {
    key: 'busan', name: '부산', english: 'BUSAN',
    tagline: '바다와 골목, 미식이 공존하는 항구도시',
    keywords: ['해변', '야경', '시장'],
    image: 'assets/activity.png',
    center: { lat: 35.14, lng: 129.10 }
  },
  gyeongju: {
    key: 'gyeongju', name: '경주', english: 'GYEONGJU',
    tagline: '천년 고도, 고요한 한옥과 유적의 도시',
    keywords: ['유적', '한옥', '야경'],
    image: 'assets/healing.png',
    center: { lat: 35.83, lng: 129.24 }
  },
  yeosu: {
    key: 'yeosu', name: '여수', english: 'YEOSU',
    tagline: '밤바다와 케이블카, 낭만의 해양도시',
    keywords: ['밤바다', '케이블카', '해산물'],
    image: 'assets/gourmet.png',
    center: { lat: 34.74, lng: 127.74 }
  },
  gangneung: {
    key: 'gangneung', name: '강릉', english: 'GANGNEUNG',
    tagline: '커피 향과 동해 바다가 만나는 도시',
    keywords: ['커피', '동해', '해변'],
    image: 'assets/activity.png',
    center: { lat: 37.78, lng: 128.90 }
  }
};

// 별칭 → 정식 지역 키 (직접 입력 대응)
export const REGION_ALIASES = {
  '제주': 'jeju', '제주도': 'jeju', '제주시': 'jeju', '서귀포': 'jeju', 'jeju': 'jeju',
  '부산': 'busan', '부산광역시': 'busan', 'busan': 'busan', '해운대': 'busan',
  '경주': 'gyeongju', '경주시': 'gyeongju', 'gyeongju': 'gyeongju',
  '여수': 'yeosu', '여수시': 'yeosu', 'yeosu': 'yeosu',
  '강릉': 'gangneung', '강릉시': 'gangneung', 'gangneung': 'gangneung'
};

function mkPlace(region, key, name, category, slots, lat, lng, price, concepts, opts) {
  const o = opts || {};
  const isStay = category === '숙소';
  const isFood = category === '음식점';
  const isCafe = category === '카페';
  let defaultDuration = 90;
  if (isStay) defaultDuration = 0;
  else if (isFood) defaultDuration = (slots.indexOf('lunch') >= 0 && slots.indexOf('dinner') < 0) ? 70 : 90;
  else if (isCafe) defaultDuration = 60;
  const defaultBooking = isStay || category === '체험';
  const indoorDefault = isStay || isFood || isCafe ? true : false;
  return {
    id: region + '-' + key,
    region: region,
    name: name,
    category: category,
    tag: o.tag || '',
    slots: slots,
    lat: lat,
    lng: lng,
    address: o.addr || '(샘플 주소) ' + REGIONS[region].name + ' 일대',
    desc: o.desc || '',
    durationMin: o.d !== undefined ? o.d : defaultDuration,
    price: price,
    priceUnit: isStay ? 'perNight' : 'perPerson',
    priceNote: isStay ? '2인 1객실 · 1박 기준' : (category === '관광지' ? '1인 입장료' : '1인 기준'),
    indoor: o.indoor !== undefined ? o.indoor : indoorDefault,
    bookingRequired: o.booking !== undefined ? o.booking : defaultBooking,
    bookingNote: o.bookingNote || (o.booking === false ? '예약 없이 방문 가능(샘플 기준)' : '사전 예약 권장'),
    tags: o.tags || [],
    concepts: { healing: concepts[0], gourmet: concepts[1], activity: concepts[2] },
    dataSource: DATA_SOURCE.SAMPLE,
    verified: false,
    searchQuery: o.q || name.replace(/\s*\(샘플\)/g, '') + ' ' + REGIONS[region].name
  };
}

// ------------------------------------------------------------
// 제주 (jeju)
// ------------------------------------------------------------
const JEJU = [
  // 숙소 (태그: 프리미엄 / 부티크 / 가성비)
  mkPlace('jeju', 'stay-1', '제주 오션프론트 스파 리조트 (샘플)', '숙소', ['stay'], 33.4620, 126.9360, 380000, [5, 4, 4],
    { tag: '프리미엄', desc: '성산일출봉을 바라보는 오션뷰 객실과 인피니티풀·스파를 갖춘 프리미엄 리조트.', addr: '(샘플 주소) 제주 서귀포시 성산읍 해안로 일대', bookingNote: '성수기 2주 전 예약 권장' }),
  mkPlace('jeju', 'stay-2', '제주 한옥 부티크 스테이 (샘플)', '숙소', ['stay'], 33.4930, 126.5320, 240000, [4, 5, 3],
    { tag: '부티크', desc: '돌담과 한옥을 개조한 조용한 부티크 스테이. 로컬 조식과 다과 제공.', addr: '(샘플 주소) 제주 제주시 구도심 일대' }),
  mkPlace('jeju', 'stay-3', '서귀포 게스트하우스 (샘플)', '숙소', ['stay'], 33.2480, 126.5650, 110000, [3, 3, 4],
    { tag: '가성비', desc: '서귀포 중심가의 깔끔한 가성비 숙소. 올레시장 도보 5분.', addr: '(샘플 주소) 제주 서귀포시 중앙로 일대' }),

  // 음식점
  mkPlace('jeju', 'food-1', '성산 해녀의 밥상 (샘플)', '음식점', ['lunch', 'dinner'], 33.4590, 126.9400, 18000, [4, 5, 4],
    { tags: ['한식', '해산물'], desc: '성게미역국과 전복돌솥밥을 내는 성산 앞바다 해산물 한 상.', booking: false }),
  mkPlace('jeju', 'food-2', '애월 흑돼지 구이 (샘플)', '음식점', ['dinner'], 33.4630, 126.3120, 38000, [3, 5, 4],
    { tags: ['한식'], desc: '숯불에 구운 제주 흑돼지 오겹살과 해물된장찌개.', booking: true, bookingNote: '주말 저녁은 예약 권장' }),
  mkPlace('jeju', 'food-3', '서귀포 고기국수 명가 (샘플)', '음식점', ['lunch'], 33.2500, 126.5640, 13000, [3, 5, 4],
    { tags: ['한식'], desc: '사골 육수에 돼지고기를 듬뿍 올린 서귀포 향토 고기국수.', booking: false }),
  mkPlace('jeju', 'food-4', '오설록 차밭 정식 (샘플)', '음식점', ['lunch', 'dinner'], 33.3070, 126.2900, 28000, [5, 4, 2],
    { tags: ['한식', '채식'], desc: '녹차를 활용한 정식과 차밭 뷰 테이블.' }),
  mkPlace('jeju', 'food-5', '동문시장 야식 골목 (샘플)', '음식점', ['dinner', 'night'], 33.5116, 126.5291, 22000, [2, 5, 3],
    { tags: ['한식', '해산물'], desc: '빙떡·오메기떡·해산물 구이를 골라 먹는 시장 안 먹거리 골목.', booking: false }),

  // 카페
  mkPlace('jeju', 'cafe-1', '월정리 오션 카페 (샘플)', '카페', ['cafe'], 33.5580, 126.7980, 9000, [5, 3, 3],
    { tags: ['카페'], desc: '월정리 해변을 바라보는 통창 카페. 수제 감귤 에이드와 당근 케이크.' }),
  mkPlace('jeju', 'cafe-2', '한옥 찻집 (샘플)', '카페', ['cafe'], 33.4920, 126.5300, 8000, [4, 4, 2],
    { tags: ['카페'], desc: '제주 차와 전통 다과를 내는 조용한 한옥 찻집.' }),

  // 관광지
  mkPlace('jeju', 'attr-1', '성산일출봉', '관광지', ['morning', 'afternoon'], 33.4581, 126.9428, 5000, [3, 2, 5],
    { indoor: false, d: 90, desc: '유네스코 세계자연유산 화산 분출구. 정상까지 왕복 약 40분.', addr: '제주 서귀포시 성산읍 성산리' }),
  mkPlace('jeju', 'attr-2', '만장굴', '관광지', ['morning', 'afternoon'], 33.5286, 126.7717, 4000, [3, 2, 4],
    { indoor: true, d: 60, desc: '길이 약 7.4km의 용암동굴 중 공개 구간. 여름에도 시원한 실내 코스.', addr: '제주 제주시 구좌읍 만장굴길' }),
  mkPlace('jeju', 'attr-3', '해동용궁사', '관광지', ['morning'], 33.5261, 126.6244, 0, [5, 3, 3],
    { indoor: false, d: 60, desc: '바다 위에 세워진 사찰. 아침 산책 코스로 좋은 곳.', addr: '제주 제주시 구좌읍 용궁길' }),
  mkPlace('jeju', 'attr-4', '아쿠아플라넷 제주', '관광지', ['morning', 'afternoon'], 33.4331, 126.9282, 39000, [4, 3, 4],
    { indoor: true, d: 120, desc: '대형 수족관과 해양 공연을 갖춘 실내 아쿠아리움.', addr: '제주 서귀포시 성산읍 섭지코지로' }),
  mkPlace('jeju', 'attr-5', '제주 동문시장', '관광지', ['afternoon', 'night'], 33.5116, 126.5291, 0, [2, 5, 2],
    { indoor: true, d: 90, desc: '제주 최대 재래시장. 저녁부터 야시장 포장마차가 열림.', addr: '제주 제주시 동문로 일대' }),
  mkPlace('jeju', 'attr-6', '오설록 티뮤지엄', '관광지', ['morning', 'afternoon'], 33.3060, 126.2890, 0, [5, 4, 2],
    { indoor: true, d: 90, desc: '차밭 한가운데의 차 박물관과 티 카페.', addr: '제주 서귀포시 안덕면 녹차분재로' }),
  mkPlace('jeju', 'attr-7', '협재해변', '관광지', ['afternoon'], 33.3948, 126.2397, 0, [5, 2, 4],
    { indoor: false, d: 90, desc: '에메랄드빛 바다와 비양도 전망이 어우러진 해변.', addr: '제주 제주시 한림읍 협재리' }),
  mkPlace('jeju', 'attr-8', '서귀포 매일올레시장', '관광지', ['afternoon', 'night'], 33.2498, 126.5630, 0, [2, 5, 2],
    { indoor: true, d: 90, desc: '서귀포 대표 시장. 감귤주스와 하르방 우산빵 등 먹거리.', addr: '제주 서귀포시 중앙로 일대' }),
  mkPlace('jeju', 'attr-9', '쇠소깍', '관광지', ['afternoon'], 33.2522, 126.6229, 0, [4, 2, 4],
    { indoor: false, d: 90, desc: '효돈천 계곡과 바다가 만나는 곳. 전통 배 체험.', addr: '제주 서귀포시 하효동 일대' }),
  mkPlace('jeju', 'attr-10', '새연교', '관광지', ['night'], 33.2385, 126.5628, 0, [5, 2, 3],
    { indoor: false, d: 50, desc: '야간 조명이 아름다운 서귀포 부두 보행교.', addr: '제주 서귀포시 서귀동 일대' }),
  mkPlace('jeju', 'attr-11', '제주도립미술관', '관광지', ['morning', 'afternoon'], 33.4725, 126.4935, 2000, [4, 2, 1],
    { indoor: true, d: 90, desc: '제주 자연과 예술을 다루는 공립 미술관.', addr: '제주 제주시 연미길' }),
  mkPlace('jeju', 'attr-12', '사려니숲길', '관광지', ['morning', 'afternoon'], 33.4320, 126.6400, 0, [5, 2, 4],
    { indoor: false, d: 120, desc: '삼나무 숲길을 걸으며 쉬어가는 편안한 숲길.', addr: '제주 제주시 조천읍 교래리' }),

  // 체험
  mkPlace('jeju', 'exp-1', '제주 해녀 문화 다이빙 체험 (샘플)', '체험', ['morning', 'afternoon'], 33.5250, 126.6300, 55000, [2, 2, 5],
    { indoor: false, d: 150, tags: ['액티비티'], desc: '해녀 문화 해설과 얕은 바다 스노클링을 함께하는 체험.' }),
  mkPlace('jeju', 'exp-2', '감귤밭 수확 체험 (샘플)', '체험', ['morning', 'afternoon'], 33.3100, 126.5900, 25000, [4, 3, 4],
    { indoor: false, d: 90, desc: '감귤밭에서 직접 딴 감귤과 감귤청 만들기.' }),
  mkPlace('jeju', 'exp-3', '제주 공방 도자기 클래스 (샘플)', '체험', ['morning', 'afternoon'], 33.4900, 126.5350, 45000, [4, 2, 3],
    { indoor: true, d: 120, desc: '제주 흙으로 접시를 빚는 실내 원데이 클래스.' }),

  // 동부(성산·구좌) 밀도 보강 — 2~3일 일정이 섬 동쪽에서 무리 없이 이어지도록
  mkPlace('jeju', 'food-6', '성산 흑돼지 해물구이 (샘플)', '음식점', ['dinner'], 33.4560, 126.9380, 36000, [3, 5, 4],
    { tags: ['한식', '해산물'], desc: '성산항 근처 숯불 흑돼지와 해산물 모둠구이.' }),
  mkPlace('jeju', 'food-7', '월정리 해변 브런치 (샘플)', '음식점', ['lunch'], 33.5570, 126.7970, 19000, [4, 4, 4],
    { tags: ['양식', '카페'], desc: '월정리 바다를 보며 먹는 브런치와 샐러드.', booking: false }),
  mkPlace('jeju', 'food-8', '구좌 해녀 김밥집 (샘플)', '음식점', ['lunch'], 33.5300, 126.7700, 11000, [3, 5, 4],
    { tags: ['한식', '해산물'], desc: '구좌 해산물을 넣은 해녀 김밥과 전복죽.', booking: false }),
  mkPlace('jeju', 'food-9', '비자림 정원 한상 (샘플)', '음식점', ['dinner'], 33.4900, 126.8120, 29000, [4, 4, 3],
    { tags: ['한식', '채식'], desc: '비자림 입구의 채식 위주 정갈한 한 상.' }),
  mkPlace('jeju', 'attr-13', '김녕미로공원', '관광지', ['morning', 'afternoon'], 33.5380, 126.7350, 5500, [3, 2, 4],
    { indoor: false, d: 70, desc: '돌미로를 걸으며 즐기는 체험형 공원.', addr: '제주 제주시 구좌읍 만장굴길' }),
  mkPlace('jeju', 'attr-14', '비자림', '관광지', ['morning', 'afternoon'], 33.4890, 126.8100, 5000, [5, 2, 4],
    { indoor: false, d: 90, desc: '천년 비자나무가 빽빽한 숲길.', addr: '제주 제주시 구좌읍 비자숲길' }),
  mkPlace('jeju', 'exp-4', '성산 일출 요가 클래스 (샘플)', '체험', ['morning'], 33.4600, 126.9400, 25000, [5, 2, 2],
    { indoor: false, d: 80, desc: '해변에서 해 뜰 때 진행하는 80분 요가.' })
];

// ------------------------------------------------------------
// 부산 (busan)
// ------------------------------------------------------------
const BUSAN = [
  mkPlace('busan', 'stay-1', '해운대 오션 스위트 호텔 (샘플)', '숙소', ['stay'], 35.1595, 129.1585, 350000, [5, 4, 4],
    { tag: '프리미엄', desc: '해운대 해수욕장 도보 1분. 오션뷰 객실과 스파·라운지.', addr: '(샘플 주소) 부산 해운대구 해운대해변로 일대' }),
  mkPlace('busan', 'stay-2', '광안리 부티크 스테이 (샘플)', '숙소', ['stay'], 35.1522, 129.1190, 220000, [4, 5, 4],
    { tag: '부티크', desc: '광안대교 야경이 통창으로 보이는 감성 부티크 숙소.', addr: '(샘플 주소) 부산 수영구 광안해변로 일대' }),
  mkPlace('busan', 'stay-3', '부산역 비즈니스 호텔 (샘플)', '숙소', ['stay'], 35.1150, 129.0415, 108000, [3, 4, 4],
    { tag: '가성비', desc: '부산역·자갈치시장 접근이 편한 가성비 호텔.', addr: '(샘플 주소) 부산 동구 중앙대로 일대' }),

  mkPlace('busan', 'food-1', '자갈치 해산물 포장마차 (샘플)', '음식점', ['lunch', 'dinner'], 35.0968, 129.0306, 26000, [3, 5, 4],
    { tags: ['해산물', '한식'], desc: '자갈치시장 안 포장마차에서 즐기는 제철 해산물.', booking: false }),
  mkPlace('busan', 'food-2', '부산 돼지국밥 노포 (샘플)', '음식점', ['lunch'], 35.1000, 129.0350, 11000, [3, 5, 4],
    { tags: ['한식'], desc: '진한 사골 육수와 수육이 듬뿍 든 부산 향토 국밥.', booking: false }),
  mkPlace('busan', 'food-3', '광안리 조개구이 (샘플)', '음식점', ['dinner'], 35.1535, 129.1195, 42000, [3, 5, 4],
    { tags: ['해산물'], desc: '광안대교 야경을 보며 즐기는 조개구이와 라면.', booking: true, bookingNote: '주말 저녁 예약 권장' }),
  mkPlace('busan', 'food-4', '서면 로컬 맛집 골목 (샘플)', '음식점', ['dinner'], 35.1575, 129.0590, 25000, [2, 5, 3],
    { tags: ['한식'], desc: '어묵탕·밀면·씨앗호떡까지 골라 먹는 서면 골목.', booking: false }),
  mkPlace('busan', 'food-5', '해운대 브런치 키친 (샘플)', '음식점', ['lunch'], 35.1600, 129.1620, 19000, [4, 4, 4],
    { tags: ['양식', '카페'], desc: '해변 근처의 가벼운 브런치와 샐러드 볼.', booking: false }),

  mkPlace('busan', 'cafe-1', '광안리 루프탑 카페 (샘플)', '카페', ['cafe'], 35.1530, 129.1180, 9500, [5, 3, 3],
    { tags: ['카페'], desc: '광안대교가 한눈에 보이는 루프탑 카페.' }),
  mkPlace('busan', 'cafe-2', '영도 바다 카페 (샘플)', '카페', ['cafe'], 35.0785, 129.0440, 8500, [4, 4, 3],
    { tags: ['카페'], desc: '흰여울문화마을 아래 바다를 바라보는 카페.' }),

  mkPlace('busan', 'attr-1', '해운대해수욕장', '관광지', ['morning', 'afternoon'], 35.1587, 129.1604, 0, [4, 3, 4],
    { indoor: false, d: 90, desc: '부산 대표 해변. 낮에는 바다, 밤에는 마천루 야경.', addr: '부산 해운대구 우동' }),
  mkPlace('busan', 'attr-2', '해동용궁사', '관광지', ['morning'], 35.1884, 129.2232, 0, [5, 3, 3],
    { indoor: false, d: 70, desc: '기암절벽 위 바다 사찰. 일출 명소.', addr: '부산 기장군 기장읍 용궁길' }),
  mkPlace('busan', 'attr-3', '감천문화마을', '관광지', ['morning', 'afternoon'], 35.0975, 129.0106, 0, [4, 3, 3],
    { indoor: false, d: 90, desc: '산복도로의 알록달록한 계단 마을.', addr: '부산 사하구 감천동 일대' }),
  mkPlace('busan', 'attr-4', '자갈치시장', '관광지', ['afternoon', 'night'], 35.0968, 129.0306, 0, [2, 5, 2],
    { indoor: true, d: 80, desc: '부산 대표 수산시장. 8층 전망대에서 항구 야경.', addr: '부산 중구 자갈치해안로' }),
  mkPlace('busan', 'attr-5', '국제시장', '관광지', ['afternoon', 'night'], 35.1011, 129.0289, 0, [2, 5, 2],
    { indoor: true, d: 80, desc: '70년 전통 시장. 씨앗호떡과 어묵거리.', addr: '부산 중구 국제시장길' }),
  mkPlace('busan', 'attr-6', '영화의전당', '관광지', ['morning', 'afternoon'], 35.1710, 129.1272, 0, [4, 3, 2],
    { indoor: true, d: 80, desc: '부산국제영화제의 무대. 독특한 지붕 구조와 야외 극장.', addr: '부산 해운대구 수영강변대로' }),
  mkPlace('busan', 'attr-7', '태종대 유원지', '관광지', ['morning', 'afternoon'], 35.0530, 129.0870, 0, [5, 2, 4],
    { indoor: false, d: 120, desc: '절벽과 바다가 만나는 유원지. 순환열차 운행.', addr: '부산 영도구 전망로' }),
  mkPlace('busan', 'attr-8', '광안리해변', '관광지', ['night'], 35.1532, 129.1186, 0, [5, 3, 3],
    { indoor: false, d: 60, desc: '광안대교 야경과 바다 바람을 즐기는 밤 산책.', addr: '부산 수영구 광안해변로' }),
  mkPlace('busan', 'attr-9', '부산박물관', '관광지', ['morning', 'afternoon'], 35.1295, 129.0942, 0, [4, 2, 2],
    { indoor: true, d: 80, desc: '부산의 역사와 문화를 다루는 시립 박물관.', addr: '부산 남구 유엔평화로' }),
  mkPlace('busan', 'attr-10', '아르떼뮤지엄 부산', '관광지', ['morning', 'afternoon'], 35.1605, 129.1625, 22000, [4, 3, 3],
    { indoor: true, d: 90, desc: '빛과 소리로 채워진 몰입형 미디어아트 전시장.', addr: '부산 해운대구 해운대해변로 일대' }),
  mkPlace('busan', 'attr-11', '흰여울문화마을', '관광지', ['afternoon'], 35.0780, 129.0450, 0, [4, 3, 3],
    { indoor: false, d: 90, desc: '영도 절벽 길을 따라 이어진 바다 마을.', addr: '부산 영도구 영선동 일대' }),
  mkPlace('busan', 'attr-12', '송도 해상케이블카', '관광지', ['morning', 'afternoon'], 35.0726, 129.0230, 20000, [3, 2, 5],
    { indoor: false, d: 80, desc: '바다 위를 가로지르는 케이블카와 송도 해수욕장.', addr: '부산 서구 송도해변로' }),

  mkPlace('busan', 'exp-1', '부산 서핑 스쿨 (샘플)', '체험', ['morning', 'afternoon'], 35.1600, 129.1660, 60000, [2, 2, 5],
    { indoor: false, d: 150, tags: ['액티비티'], desc: '송정 해변 강사와 함께하는 2시간 입문 서핑.' }),
  mkPlace('busan', 'exp-2', '부산 요트 체험 (샘플)', '체험', ['afternoon'], 35.1590, 129.1550, 75000, [3, 2, 5],
    { indoor: false, d: 90, desc: '해운대 앞바다를 도는 1시간 요트 투어.' }),
  mkPlace('busan', 'exp-3', '부산 공방 향수 클래스 (샘플)', '체험', ['morning', 'afternoon'], 35.1580, 129.0590, 40000, [4, 3, 2],
    { indoor: true, d: 90, desc: '부산의 바다 향을 담은 향수 만들기.' })
];

// ------------------------------------------------------------
// 경주 (gyeongju)
// ------------------------------------------------------------
const GYEONGJU = [
  mkPlace('gyeongju', 'stay-1', '보문호 호텔 리조트 (샘플)', '숙소', ['stay'], 35.8450, 129.2780, 330000, [5, 4, 4],
    { tag: '프리미엄', desc: '보문호 호수를 끼고 있는 프리미엄 리조트. 스파와 레스토랑.', addr: '(샘플 주소) 경주시 보문로 일대' }),
  mkPlace('gyeongju', 'stay-2', '황리단길 한옥 스테이 (샘플)', '숙소', ['stay'], 35.8365, 129.2125, 230000, [4, 5, 4],
    { tag: '부티크', desc: '황리단길 골목 안의 고즈넉한 한옥 스테이.', addr: '(샘플 주소) 경주시 포석로 일대' }),
  mkPlace('gyeongju', 'stay-3', '경주 시외버스터미널 게스트하우스 (샘플)', '숙소', ['stay'], 35.8330, 129.2110, 95000, [3, 3, 4],
    { tag: '가성비', desc: '터미널과 첨성대 도보권의 가성비 숙소.', addr: '(샘플 주소) 경주시 노서동 일대' }),

  mkPlace('gyeongju', 'food-1', '경주 쌈밥 한상 (샘플)', '음식점', ['lunch', 'dinner'], 35.8350, 129.2130, 20000, [4, 5, 3],
    { tags: ['한식', '채식'], desc: '직접 기른 열두 가지 쌈과 보리밥을 내는 경주 전통 쌈밥.', booking: false }),
  mkPlace('gyeongju', 'food-2', '황리단길 경주술밥집 (샘플)', '음식점', ['dinner'], 35.8362, 129.2142, 26000, [3, 5, 4],
    { tags: ['한식'], desc: '경주 법주로 지은 술밥과 제철 반찬.', booking: true, bookingNote: '저녁 예약 권장' }),
  mkPlace('gyeongju', 'food-3', '경주 국수거리 (샘플)', '음식점', ['lunch'], 35.8368, 129.2110, 12000, [3, 5, 4],
    { tags: ['한식'], desc: '멸치 육수 잔치국수와 보리밥을 파는 국수 골목.', booking: false }),
  mkPlace('gyeongju', 'food-4', '보문호 카페 레스토랑 (샘플)', '음식점', ['dinner'], 35.8455, 129.2790, 45000, [4, 4, 3],
    { tags: ['양식'], desc: '호수 뷰 코스 요리와 와인.' }),
  mkPlace('gyeongju', 'food-5', '한옥 브런치 (샘플)', '음식점', ['lunch'], 35.8360, 129.2135, 18000, [4, 4, 3],
    { tags: ['한식', '카페'], desc: '한옥 마당에서 즐기는 전통 다과 브런치.', booking: false }),

  mkPlace('gyeongju', 'cafe-1', '황리단길 로스터리 카페 (샘플)', '카페', ['cafe'], 35.8366, 129.2138, 8500, [4, 4, 3],
    { tags: ['카페'], desc: '직접 볶은 원두와 수제 디저트를 내는 카페.' }),
  mkPlace('gyeongju', 'cafe-2', '보문호 뷰 카페 (샘플)', '카페', ['cafe'], 35.8448, 129.2775, 9000, [5, 3, 3],
    { tags: ['카페'], desc: '호수를 바라보며 쉬어가는 카페.' }),

  mkPlace('gyeongju', 'attr-1', '불국사', '관광지', ['morning', 'afternoon'], 35.7900, 129.3320, 6000, [4, 3, 3],
    { indoor: false, d: 100, desc: '유네스코 세계문화유산. 다보탑과 석가탑, 대웅전.', addr: '경주시 불국로' }),
  mkPlace('gyeongju', 'attr-2', '첨성대', '관광지', ['morning', 'afternoon'], 35.8347, 129.2179, 0, [4, 3, 3],
    { indoor: false, d: 40, desc: '신라 시대 천문대. 야간 개방 시 조명이 아름다움.', addr: '경주시 인왕동' }),
  mkPlace('gyeongju', 'attr-3', '대릉원', '관광지', ['morning', 'afternoon'], 35.8368, 129.2103, 0, [4, 3, 3],
    { indoor: false, d: 70, desc: '신라 왕들의 거대한 고분 군락.', addr: '경주시 계림로' }),
  mkPlace('gyeongju', 'attr-4', '동궁과 월지', '관광지', ['night'], 35.8349, 129.2266, 3000, [5, 4, 3],
    { indoor: false, d: 70, desc: '달빛 아래 연못에 비친 신라 궁궐터의 야경.', addr: '경주시 원화로' }),
  mkPlace('gyeongju', 'attr-5', '국립경주박물관', '관광지', ['morning', 'afternoon'], 35.8290, 129.2280, 0, [5, 3, 2],
    { indoor: true, d: 90, desc: '성덕대왕신종과 천마총 금관 등 신라 유물 보물창고.', addr: '경주시 일정로' }),
  mkPlace('gyeongju', 'attr-6', '월정교', '관광지', ['night'], 35.8320, 129.2160, 0, [5, 4, 3],
    { indoor: false, d: 40, desc: '신라 왕궁으로 가던 다리. 야간 조명이 아름다움.', addr: '경주시 교동 일대' }),
  mkPlace('gyeongju', 'attr-7', '보문호', '관광지', ['afternoon'], 35.8440, 129.2800, 0, [5, 3, 4],
    { indoor: false, d: 70, desc: '자전거와 산책로가 잘 갖춰진 호수 공원.', addr: '경주시 보문동 일대' }),
  mkPlace('gyeongju', 'attr-8', '양동마을', '관광지', ['morning', 'afternoon'], 35.9980, 129.2610, 4000, [5, 3, 2],
    { indoor: false, d: 120, desc: '유네스코 세계문화유산 반촌 마을.', addr: '경주시 강동면 양동마을길' }),
  mkPlace('gyeongju', 'attr-9', '분황사', '관광지', ['morning'], 35.8400, 129.2320, 0, [4, 2, 2],
    { indoor: false, d: 40, desc: '모전석탑이 있는 신라 고찰.', addr: '경주시 분황로' }),
  mkPlace('gyeongju', 'attr-10', '솔거미술관', '관광지', ['morning', 'afternoon'], 35.8360, 129.2775, 0, [4, 2, 2],
    { indoor: true, d: 70, desc: '경주엑스포대공원 안의 미술관.', addr: '경주시 보문로 일대' }),
  mkPlace('gyeongju', 'attr-11', '경주동궁원', '관광지', ['afternoon'], 35.8310, 129.2520, 5000, [4, 2, 3],
    { indoor: true, d: 80, desc: '열대식물관과 사슴 방사장이 있는 생태 공원.', addr: '경주시 천군동 일대' }),

  mkPlace('gyeongju', 'exp-1', '경주 한복 입고 신라 걷기 (샘플)', '체험', ['morning', 'afternoon'], 35.8362, 129.2135, 30000, [3, 4, 3],
    { indoor: false, d: 120, desc: '한복 대여와 헤어 스타일링 후 첨성대 코스 촬영.' }),
  mkPlace('gyeongju', 'exp-2', '경주 도자기 빚기 체험 (샘플)', '체험', ['morning', 'afternoon'], 35.8300, 129.2100, 42000, [4, 2, 3],
    { indoor: true, d: 110, desc: '신라 토기에서 영감을 받은 도자기 클래스.' }),
  mkPlace('gyeongju', 'exp-3', '보문호 카약 체험 (샘플)', '체험', ['afternoon'], 35.8450, 129.2810, 35000, [2, 2, 5],
    { indoor: false, d: 90, tags: ['액티비티'], desc: '보문호 수면 위를 노 저어 둘러보는 카약.' })
];

// ------------------------------------------------------------
// 여수 (yeosu)
// ------------------------------------------------------------
const YEOSU = [
  mkPlace('yeosu', 'stay-1', '여수 오션뷰 리조트 (샘플)', '숙소', ['stay'], 34.7420, 127.7490, 350000, [5, 4, 4],
    { tag: '프리미엄', desc: '여수 밤바다를 정면으로 바라보는 오션뷰 리조트.', addr: '(샘플 주소) 여수시 종화동 해안 일대' }),
  mkPlace('yeosu', 'stay-2', '종화동 부티크 스테이 (샘플)', '숙소', ['stay'], 34.7408, 127.7448, 220000, [4, 5, 4],
    { tag: '부티크', desc: '낭만포차거리 도보 3분. 바다 전망 루프탑이 있는 부티크 숙소.', addr: '(샘플 주소) 여수시 종화동 일대' }),
  mkPlace('yeosu', 'stay-3', '여수 엑스포 게스트하우스 (샘플)', '숙소', ['stay'], 34.7505, 127.7480, 98000, [3, 3, 4],
    { tag: '가성비', desc: '엑스포 해양공원 도보권의 가성비 숙소.', addr: '(샘플 주소) 여수시 덕충동 일대' }),

  mkPlace('yeosu', 'food-1', '여수 낭만포차 (샘플)', '음식점', ['dinner'], 34.7405, 127.7445, 28000, [3, 5, 4],
    { tags: ['해산물', '한식'], desc: '여수 밤바다를 보며 즐기는 해산물 포차 음식.', booking: false }),
  mkPlace('yeosu', 'food-2', '여수 게장백반 (샘플)', '음식점', ['lunch', 'dinner'], 34.7390, 127.7460, 22000, [4, 5, 3],
    { tags: ['해산물', '한식'], desc: '게장과 서대회를 곁들인 여수 백반.', booking: false }),
  mkPlace('yeosu', 'food-3', '여수 서시장 먹자골목 (샘플)', '음식점', ['lunch'], 34.7380, 127.7450, 13000, [2, 5, 4],
    { tags: ['한식'], desc: '여수 서시장 안의 갯장어·아귀찜·국수 골목.', booking: false }),
  mkPlace('yeosu', 'food-4', '돌산 갯장어 구이 (샘플)', '음식점', ['lunch', 'dinner'], 34.7100, 127.7500, 35000, [3, 5, 4],
    { tags: ['해산물'], desc: '돌산도에서 막 잡은 갯장어 숯불구이.' }),
  mkPlace('yeosu', 'food-5', '여수 오션 브런치 (샘플)', '음식점', ['lunch'], 34.7425, 127.7485, 19000, [4, 4, 3],
    { tags: ['양식', '카페'], desc: '바다 전망의 브런치 카페 식사.', booking: false }),

  mkPlace('yeosu', 'cafe-1', '오동도 뷰 카페 (샘플)', '카페', ['cafe'], 34.7435, 127.7660, 8500, [5, 3, 3],
    { tags: ['카페'], desc: '오동도 앞바다를 바라보는 카페.' }),
  mkPlace('yeosu', 'cafe-2', '여수 밤바다 루프탑 카페 (샘플)', '카페', ['cafe'], 34.7412, 127.7452, 9500, [4, 4, 3],
    { tags: ['카페'], desc: '밤바다와 케이블카 야경을 보는 루프탑 카페.' }),

  mkPlace('yeosu', 'attr-1', '오동도', '관광지', ['morning', 'afternoon'], 34.7430, 127.7670, 0, [5, 3, 3],
    { indoor: false, d: 90, desc: '동백나무가 가득한 섬. 방파제 산책로로 걸어 들어감.', addr: '여수시 수정동 일대' }),
  mkPlace('yeosu', 'attr-2', '여수 해상케이블카', '관광지', ['morning', 'afternoon'], 34.7410, 127.7360, 22000, [3, 2, 5],
    { indoor: false, d: 70, desc: '자산공원과 오동도를 잇는 바다 위 케이블카.', addr: '여수시 자산동 일대' }),
  mkPlace('yeosu', 'attr-3', '여수 엑스포 해양공원', '관광지', ['afternoon', 'night'], 34.7510, 127.7470, 0, [4, 3, 3],
    { indoor: false, d: 80, desc: '빅오 조형물과 음악분수, 밤바다 산책.', addr: '여수시 덕충동 일대' }),
  mkPlace('yeosu', 'attr-4', '향일암', '관광지', ['morning'], 34.6940, 127.8000, 0, [5, 3, 4],
    { indoor: false, d: 100, desc: '바다를 마주한 기암절벽 사찰. 일출 명소.', addr: '여수시 돌산읍 향일암로' }),
  mkPlace('yeosu', 'attr-5', '진남관', '관광지', ['morning', 'afternoon'], 34.7410, 127.7410, 0, [4, 2, 2],
    { indoor: true, d: 50, desc: '국보로 지정된 조선 수군의 대표 건축물.', addr: '여수시 동문로' }),
  mkPlace('yeosu', 'attr-6', '이순신광장', '관광지', ['afternoon', 'night'], 34.7415, 127.7455, 0, [3, 4, 3],
    { indoor: false, d: 50, desc: '이순신 장군 동상과 남해 바다가 있는 광장.', addr: '여수시 중앙동 일대' }),
  mkPlace('yeosu', 'attr-7', '아르떼뮤지엄 여수', '관광지', ['morning', 'afternoon'], 34.7680, 127.7150, 22000, [4, 3, 3],
    { indoor: true, d: 90, desc: '빛과 소리로 채워진 몰입형 미디어아트 전시장.', addr: '여수시 웅천동 일대' }),
  mkPlace('yeosu', 'attr-8', '웅천친수공원', '관광지', ['afternoon'], 34.7280, 127.7150, 0, [4, 2, 3],
    { indoor: false, d: 70, desc: '인공 해변과 산책로가 이어진 수변 공원.', addr: '여수시 웅천동 일대' }),
  mkPlace('yeosu', 'attr-9', '교동시장', '관광지', ['afternoon'], 34.7380, 127.7455, 0, [2, 5, 2],
    { indoor: true, d: 70, desc: '전복·해산물과 주전부리를 파는 로컬 시장.', addr: '여수시 교동 일대' }),
  mkPlace('yeosu', 'attr-10', '여수 해양레일바이크', '관광지', ['morning', 'afternoon'], 34.7380, 127.7460, 15000, [2, 2, 5],
    { indoor: false, d: 70, desc: '바다를 따라 달리는 레일바이크.', addr: '여수시 만흥동 일대' }),

  mkPlace('yeosu', 'exp-1', '여수 요트 투어 (샘플)', '체험', ['afternoon'], 34.7420, 127.7480, 68000, [3, 2, 5],
    { indoor: false, d: 90, tags: ['액티비티'], desc: '밤바다 노을 요트 크루즈.' }),
  mkPlace('yeosu', 'exp-2', '여수 해산물 요리 클래스 (샘플)', '체험', ['morning', 'afternoon'], 34.7410, 127.7450, 45000, [2, 4, 3],
    { indoor: true, d: 110, desc: '여수 해산물로 만드는 가정식 요리 클래스.' }),
  mkPlace('yeosu', 'exp-3', '여수 케이블카 선셋 패키지 (샘플)', '체험', ['afternoon'], 34.7410, 127.7360, 38000, [4, 2, 4],
    { indoor: false, d: 90, desc: '선셋 시간대 케이블카와 스카이플라이어 체험.' })
];

// ------------------------------------------------------------
// 강릉 (gangneung)
// ------------------------------------------------------------
const GANGNEUNG = [
  mkPlace('gangneung', 'stay-1', '경포 오션뷰 리조트 (샘플)', '숙소', ['stay'], 37.7960, 128.8955, 330000, [5, 4, 4],
    { tag: '프리미엄', desc: '경포해변 도보 3분. 오션뷰 객실과 사우나.', addr: '(샘플 주소) 강릉시 경포로 일대' }),
  mkPlace('gangneung', 'stay-2', '안목 부티크 스테이 (샘플)', '숙소', ['stay'], 37.7715, 128.9465, 215000, [4, 5, 4],
    { tag: '부티크', desc: '안목 커피거리 근처의 감성 부티크 숙소.', addr: '(샘플 주소) 강릉시 창해로 일대' }),
  mkPlace('gangneung', 'stay-3', '강릉역 게스트하우스 (샘플)', '숙소', ['stay'], 37.7650, 128.9020, 92000, [3, 3, 4],
    { tag: '가성비', desc: '강릉역과 시내 접근이 좋은 가성비 숙소.', addr: '(샘플 주소) 강릉시 교동 일대' }),

  mkPlace('gangneung', 'food-1', '초당 순두부 한상 (샘플)', '음식점', ['lunch'], 37.7920, 128.9100, 13000, [4, 5, 3],
    { tags: ['한식', '채식'], desc: '바로 만든 초당 순두부와 콩밥.', booking: false }),
  mkPlace('gangneung', 'food-2', '주문진 수산시장 회센터 (샘플)', '음식점', ['lunch', 'dinner'], 37.8920, 128.8280, 28000, [3, 5, 4],
    { tags: ['해산물'], desc: '주문진항에서 막 잡은 생선과 활어회.', booking: false }),
  mkPlace('gangneung', 'food-3', '강릉 쫄면·장칼국수 노포 (샘플)', '음식점', ['lunch'], 37.7680, 128.9020, 10000, [3, 5, 4],
    { tags: ['한식'], desc: '매콤한 쫄면과 진한 장칼국수.', booking: false }),
  mkPlace('gangneung', 'food-4', '경포 해변 제철 물회 (샘플)', '음식점', ['dinner'], 37.7940, 128.8970, 24000, [3, 5, 4],
    { tags: ['해산물'], desc: '여름엔 물회, 겨울엔 맑은 탕으로 나오는 해변 맛집.', booking: false }),
  mkPlace('gangneung', 'food-5', '강릉 디쉬 브런치 (샘플)', '음식점', ['dinner'], 37.7715, 128.9470, 38000, [4, 4, 3],
    { tags: ['양식'], desc: '동해 바다를 보며 즐기는 코스 브런치.' }),

  mkPlace('gangneung', 'cafe-1', '안목해변 커피거리 (샘플)', '카페', ['cafe'], 37.7710, 128.9470, 8000, [5, 4, 3],
    { tags: ['카페'], desc: '바다 전망 로스터리 카페의 핸드드립과 스콘.' }),
  mkPlace('gangneung', 'cafe-2', '경포 솔밭 카페 (샘플)', '카페', ['cafe'], 37.7945, 128.8985, 8500, [5, 3, 3],
    { tags: ['카페'], desc: '소나무 숲 사이 조용한 카페.' }),

  mkPlace('gangneung', 'attr-1', '경포대·경포해변', '관광지', ['morning', 'afternoon'], 37.7950, 128.8960, 0, [5, 3, 4],
    { indoor: false, d: 90, desc: '강릉 대표 해변과 누정 경포대.', addr: '강릉시 경포로 일대' }),
  mkPlace('gangneung', 'attr-2', '오죽헌', '관광지', ['morning', 'afternoon'], 37.7750, 128.8780, 3000, [5, 3, 2],
    { indoor: false, d: 60, desc: '신사임당과 율곡 이이가 태어난 고택.', addr: '강릉시 율곡로' }),
  mkPlace('gangneung', 'attr-3', '정동심곡 바다부채길', '관광지', ['morning', 'afternoon'], 37.6920, 129.0330, 0, [4, 2, 5],
    { indoor: false, d: 90, desc: '동해 해안 절벽을 따라 걷는 목재 데크 산책로.', addr: '강릉시 강동면 정동진리', booking: true, bookingNote: '탐방 예약제(무료) — 인원 제한 운영' }),
  mkPlace('gangneung', 'attr-4', '정동진 해변', '관광지', ['morning', 'night'], 37.6900, 129.0330, 0, [4, 3, 4],
    { indoor: false, d: 70, desc: '일출 명소이자 밤바다 산책지.', addr: '강릉시 강동면 정동진리' }),
  mkPlace('gangneung', 'attr-5', '하슬라아트월드', '관광지', ['morning', 'afternoon'], 37.7010, 129.0220, 18000, [4, 2, 3],
    { indoor: true, d: 90, desc: '해안 절벽 위의 미술관과 조각 정원.', addr: '강릉시 강동면 정동진리' }),
  mkPlace('gangneung', 'attr-6', '대관령 양떼목장', '관광지', ['morning', 'afternoon'], 37.6150, 128.6800, 15000, [5, 2, 4],
    { indoor: false, d: 90, desc: '초원을 달리는 양떼와 산책로.', addr: '강릉시 성산면 대관령옛길' }),
  mkPlace('gangneung', 'attr-7', '강릉 커피박물관', '관광지', ['morning', 'afternoon'], 37.7740, 128.9100, 5000, [5, 3, 2],
    { indoor: true, d: 60, desc: '한국 커피 역사와 로스팅 체험.', addr: '강릉시 왕산면' }),
  mkPlace('gangneung', 'attr-8', '강릉 선교장', '관광지', ['afternoon'], 37.7950, 128.8800, 5000, [5, 3, 2],
    { indoor: false, d: 70, desc: '19세기 사대부 저택과 연못.', addr: '강릉시 운정길' }),
  mkPlace('gangneung', 'attr-9', '주문진항', '관광지', ['afternoon'], 37.8920, 128.8270, 0, [3, 5, 3],
    { indoor: false, d: 60, desc: '동해 수산물 시장과 방파제 산책.', addr: '강릉시 주문진읍' }),
  mkPlace('gangneung', 'attr-10', '강릉아트센터', '관광지', ['morning', 'afternoon'], 37.7720, 128.8910, 0, [4, 2, 1],
    { indoor: true, d: 80, desc: '공연과 전시를 함께하는 문화 예술 공간.', addr: '강릉시 화부산로' }),

  mkPlace('gangneung', 'exp-1', '강릉 서핑 레슨 (샘플)', '체험', ['morning', 'afternoon'], 37.8380, 128.8760, 55000, [2, 2, 5],
    { indoor: false, d: 150, tags: ['액티비티'], desc: '사천진 해변에서 즐기는 입문 서핑 레슨.' }),
  mkPlace('gangneung', 'exp-2', '강릉 커피 로스팅 클래스 (샘플)', '체험', ['morning', 'afternoon'], 37.7745, 128.9105, 40000, [4, 4, 2],
    { indoor: true, d: 100, desc: '원두를 직접 볶고 드립을 배우는 클래스.' }),
  mkPlace('gangneung', 'exp-3', '대관령 트레킹 가이드 투어 (샘플)', '체험', ['morning', 'afternoon'], 37.6300, 128.7000, 45000, [3, 1, 5],
    { indoor: false, d: 180, tags: ['액티비티'], desc: '숲 해설사와 함께하는 대관령 숲길 트레킹.' })
];

export const PLACES = {
  jeju: JEJU,
  busan: BUSAN,
  gyeongju: GYEONGJU,
  yeosu: YEOSU,
  gangneung: GANGNEUNG
};

// 숙박 태그(프리미엄/부티크/가성비) 조회용
export function getLodgingTag(place) {
  return place && place.tag ? place.tag : '';
}
