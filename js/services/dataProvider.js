// ============================================================
// 딸깍여행 V2.0 — 데이터 공급자 (Data Provider)
// ------------------------------------------------------------
// 화면(UI)은 항상 이 모듈을 통해서만 장소 데이터를 읽습니다.
// Phase 1: 로컬 샘플 데이터(sample)만 사용합니다.
// Phase 2: 같은 인터페이스 뒤에서 TourAPI / 카카오 로컬 / LLM 검증 데이터로 교체합니다.
//
// 데이터 출처(dataSource) 구분:
//   sample       — Phase 1 로컬 샘플 (가격·영업정보 예시)
//   tourapi      — 한국관광공사 TourAPI 실데이터 (Phase 2)
//   kakao        — 카카오 로컬/지도 실데이터 (Phase 2)
//   llm_verified — LLM이 교차 확인한 데이터 (Phase 2)
//   user_entered — 사용자가 직접 추가한 장소 (Phase 2)
//   placeholder  — TourAPI 연동 전 "정보 확인 필요" 템플릿 슬롯
// ============================================================

import { CONFIG } from '../../config.js';
import { REGIONS, PLACES, REGION_ALIASES, DATA_SOURCE } from '../data/sampleData.js';

// ---- 지역 해석 ----
export function resolveRegionKey(text) {
  if (!text) return null;
  const raw = String(text).trim();
  if (!raw) return null;
  if (REGION_ALIASES[raw]) return REGION_ALIASES[raw];
  const lower = raw.toLowerCase();
  if (REGION_ALIASES[lower]) return REGION_ALIASES[lower];
  const aliases = Object.keys(REGION_ALIASES);
  for (let i = 0; i < aliases.length; i++) {
    const a = aliases[i];
    if (a.length >= 2 && (lower.indexOf(a.toLowerCase()) >= 0 || raw.indexOf(a) >= 0)) {
      return REGION_ALIASES[a];
    }
  }
  return null;
}

export function isSampleRegion(regionKey) {
  return !!(regionKey && PLACES[regionKey]);
}

export function getRegion(regionKey) {
  return regionKey && REGIONS[regionKey] ? REGIONS[regionKey] : null;
}

export function getRegionPlaces(regionKey) {
  return regionKey && PLACES[regionKey] ? PLACES[regionKey] : [];
}

export function getSamplePlace(regionKey, placeId) {
  const list = getRegionPlaces(regionKey);
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === placeId) return list[i];
  }
  return null;
}

// 계획(plan) 안의 템플릿 슬롯까지 포함해 장소를 찾습니다.
export function getPlace(plan, placeId) {
  if (!plan || !placeId) return null;
  const regionKey = plan.regionKey;
  if (regionKey) {
    const p = getSamplePlace(regionKey, placeId);
    if (p) return p;
  }
  if (plan.templatePlaces && plan.templatePlaces[placeId]) {
    return plan.templatePlaces[placeId];
  }
  return null;
}

// ---- 출처 배지 ----
export function getBadge(place) {
  if (!place) return { label: '정보 없음', kind: 'warn' };
  if (place.dataSource === DATA_SOURCE.PLACEHOLDER || place.needsCheck) {
    return { label: '정보 확인 필요', kind: 'warn' };
  }
  if (place.dataSource === DATA_SOURCE.SAMPLE) {
    return { label: '샘플 데이터', kind: 'sample' };
  }
  if (place.dataSource === DATA_SOURCE.TOURAPI || place.dataSource === DATA_SOURCE.KAKAO) {
    return { label: 'TourAPI·카카오 실데이터', kind: 'live' };
  }
  if (place.dataSource === DATA_SOURCE.LLM_VERIFIED) {
    return { label: 'LLM 교차 확인', kind: 'verified' };
  }
  if (place.dataSource === DATA_SOURCE.USER_ENTERED) {
    return { label: '사용자 입력', kind: 'user' };
  }
  return { label: '출처 미상', kind: 'warn' };
}

export function getSourceLabel(dataSource) {
  const map = {};
  map[DATA_SOURCE.SAMPLE] = '샘플 데이터(로컬)';
  map[DATA_SOURCE.TOURAPI] = 'TourAPI';
  map[DATA_SOURCE.KAKAO] = '카카오';
  map[DATA_SOURCE.LLM_VERIFIED] = 'LLM 검증';
  map[DATA_SOURCE.USER_ENTERED] = '사용자 입력';
  map[DATA_SOURCE.PLACEHOLDER] = '정보 확인 필요(템플릿)';
  return map[dataSource] || '알 수 없음';
}

// ---- 같은 지역·유형 교체 후보 ----
export function getSwapCandidates(plan, place, options) {
  const opts = options || {};
  if (!place || place.dataSource === DATA_SOURCE.PLACEHOLDER) return [];
  const regionKey = place.region;
  const pool = getRegionPlaces(regionKey);
  const usedIds = opts.usedIds || {};
  const indoorOnly = !!opts.indoorOnly;
  let list = pool.filter(function (p) {
    if (p.id === place.id) return false;
    if (p.category !== place.category) return false;
    if (indoorOnly && !p.indoor) return false;
    if (opts.slot && p.slots.indexOf(opts.slot) < 0) return false;
    return true;
  });
  // 같은 시간대에 갈 수 있는 후보가 없으면 시간대 제한 없이 같은 유형 전체로 넓힘
  if (!list.length && opts.slot) {
    list = pool.filter(function (p) {
      if (p.id === place.id) return false;
      if (p.category !== place.category) return false;
      if (indoorOnly && !p.indoor) return false;
      return true;
    });
  }
  // 현재 일정에서 이미 쓰고 있는 곳은 뒤로, 콘셉트 점수가 높은 순으로
  const concept = plan && plan.concept ? plan.concept : 'healing';
  list.sort(function (a, b) {
    const ua = usedIds[a.id] ? 1 : 0;
    const ub = usedIds[b.id] ? 1 : 0;
    if (ua !== ub) return ua - ub;
    const sa = (a.concepts && a.concepts[concept]) || 0;
    const sb = (b.concepts && b.concepts[concept]) || 0;
    if (sb !== sa) return sb - sa;
    return a.price - b.price;
  });
  return list;
}

// ---- 연결 상태 대시보드 ----
export function getConnectionStatus() {
  const proxyOn = !!(CONFIG.API_PROXY_BASE_URL && CONFIG.API_PROXY_BASE_URL.trim());
  const kakaoKey = !!(CONFIG.KAKAO_JS_KEY && CONFIG.KAKAO_JS_KEY.trim());
  const kakaoReady = kakaoKey && !!CONFIG.KAKAO_MAP_ENABLED;
  const supabaseReady = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);

  return [
    {
      key: 'sample',
      name: '샘플 데이터 (로컬)',
      status: 'active',
      statusLabel: '연결됨 · 사용 중',
      summary: '제주·부산·경주·여수·강릉 5개 지역의 샘플 장소·일정 데이터가 앱 안에 내장되어 있습니다.',
      reason: '',
      alternative: '이 데이터는 실제 영업 정보가 아니므로 모든 장소에 "샘플 데이터" 배지가 붙습니다. 가격·좌표·체류시간은 동선·비용 계산을 위한 예시값입니다.',
      docs: 'docs/03-database-schema.md'
    },
    {
      key: 'tourapi',
      name: '한국관광공사 TourAPI',
      status: proxyOn ? 'configured' : 'not_connected',
      statusLabel: proxyOn ? '프록시 설정됨 · Phase 2에서 활성화' : '미연동',
      summary: '전국 관광지·음식점·숙박·축제의 실제 명칭·주소·좌표·운영정보·이미지를 제공하는 공공데이터 API입니다.',
      reason: '서비스키(인증키)는 브라우저에 노출하면 안 되므로 Vercel Functions 같은 서버리스 프록시 뒤에만 둘 수 있습니다. Phase 1에는 키 등록과 프록시 배포가 아직 없습니다.',
      alternative: '지금은 5개 지역 샘플 데이터로 동작하고, 그 외 지역은 "구조 미리보기(템플릿 슬롯)"로 생성합니다. TourAPI 연동 후 "정보 확인 필요" 슬롯이 실제 장소로 채워집니다.',
      docs: 'docs/04-api-and-cost.md'
    },
    {
      key: 'kakao',
      name: '카카오맵',
      status: kakaoReady ? 'configured' : 'not_connected',
      statusLabel: kakaoReady ? '연결됨 (JS SDK)' : '미연동',
      summary: '실제 배경지도 위에 번호 마커와 경로선을 그려 날짜별 동선을 보여 주는 데 사용합니다.',
      reason: kakaoReady
        ? ''
        : (kakaoKey && !kakaoReady
          ? 'config.js에 KAKAO_JS_KEY는 있지만 KAKAO_MAP_ENABLED가 false입니다. true로 바꾸고 developers.kakao.com에 사이트 도메인을 등록하세요.'
          : 'config.js에 카카오 JavaScript 키가 비어 있습니다. JavaScript 키는 도메인 제한(플랫폼 > Web > 사이트 도메인 등록)이 걸린 공개용 키입니다.'),
      alternative: kakaoReady
        ? '상세 화면의 [🗺️ 동선 지도 보기]에서 카카오맵 실지도 위에 번호 마커(숙소는 숙)·경로선이 표시됩니다. 지도 위 장소·가격은 여전히 샘플 데이터이며, SDK 로드에 실패하면 SVG 동선 미리보기로 자동 전환됩니다.'
        : '지금은 실제 위·경도를 상대 좌표로 투영한 SVG 동선 미리보기로 날짜별 핀과 이동 선을 보여 줍니다. 지도 카드에 "상대 좌표 SVG" 라벨이 표시됩니다.',
      docs: 'docs/04-api-and-cost.md'
    },
    {
      key: 'weather',
      name: '기상청 단기예보',
      status: proxyOn ? 'configured' : 'not_connected',
      statusLabel: proxyOn ? '프록시 설정됨 · Phase 2에서 활성화' : '미연동',
      summary: '여행 날짜의 강수·기온 예보에 따라 야외 일정을 자동으로 실내 대체하는 데 사용합니다.',
      reason: '공공데이터포털 인증키가 필요하며 서버리스 프록시를 거쳐야 합니다. Phase 1에는 기상청 호출 코드가 연결되어 있지 않습니다.',
      alternative: '지금은 "비 오는 날 실내 보기" 수동 미리보기 토글로 같은 동작(야외 → 실내 대체, 원래 일정 복구)을 실제로 체험할 수 있습니다. 화면에 "실시간 기상청 API 연동 전 — 수동 미리보기"라고 명시합니다.',
      docs: 'docs/04-api-and-cost.md'
    },
    {
      key: 'llm',
      name: 'LLM API (일정 생성·검증)',
      status: proxyOn ? 'configured' : 'not_connected',
      statusLabel: proxyOn ? '프록시 설정됨 · Phase 2에서 활성화' : '미연동',
      summary: '자유로운 조건(특별 조건·취향)을 읽어 일정을 조정하고, 장소 정보의 사실 여부를 교차 확인하는 데 사용합니다.',
      reason: 'LLM API 키 역시 서버리스 프록시 환경변수에만 둘 수 있고, 비용이 호출량에 비례하므로 Phase 2에서 호출 상한과 함께 붙입니다.',
      alternative: '지금은 규칙 기반 플래너(콘셉트 3종 × 지역 샘플 데이터 × Haversine 동선 계산)로 생성합니다. "특별 조건" 입력은 일정 요약과 공유 텍스트에 보관되며 Phase 2에서 일정 조정에 반영됩니다.',
      docs: 'docs/04-api-and-cost.md'
    },
    {
      key: 'supabase',
      name: 'Supabase (DB·로그인)',
      status: supabaseReady ? 'configured' : 'not_connected',
      statusLabel: supabaseReady ? 'URL·anon 키 설정됨 · Phase 2에서 활성화' : '미연동',
      summary: '여행 저장, 기기 간 동기화, 나중에 동행자와 함께 편집하는 데 사용합니다.',
      reason: '프로젝트 생성과 테이블·RLS 정책 설정이 아직 없습니다. Phase 1은 브라우저 localStorage에만 저장합니다.',
      alternative: '지금은 "나의 여행"이 이 기기의 localStorage에 영구 저장됩니다. 새로고침·재방문 후에도 유지되며, 다른 기기와는 동기화되지 않습니다.',
      docs: 'docs/03-database-schema.md'
    }
  ];
}
