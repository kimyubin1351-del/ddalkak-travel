// ============================================================
// 딸깍여행 — STEP 5: /api/tourapi/search (Vercel Serverless Function)
// ------------------------------------------------------------
// 한국관광공사 국문 관광정보 서비스(KorService2) 프록시
//   - keyword 있음          → searchKeyword2
//   - mapX·mapY 있음        → locationBasedList2
//   - 그 외(areaCode 있음)  → areaBasedList2
//   - process.env.TOURAPI_KEY 만 사용 (코드·config·응답에 키를 절대 노출하지 않음)
//   - 키 미설정 → 503 { error: 'TOURAPI_KEY_NOT_CONFIGURED' } (캐시 금지)
//   - 성공(200) → Cache-Control: public, s-maxage=86400, stale-while-revalidate=3600
//   - 허용 Origin(GitHub Pages · Vercel · localhost)만 CORS 허용
// ============================================================

'use strict';

const KOR_BASE = 'https://apis.data.go.kr/B551011/KorService2';
const UPSTREAM_TIMEOUT_MS = 8000;
const CACHE_OK = 'public, s-maxage=86400, stale-while-revalidate=3600';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/kimyubin1351-del\.github\.io$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i
];

// 지역명 → TourAPI areaCode (5개 샘플 지역 + 광역시·도)
const REGION_AREA_CODES = {
  '서울': 1, '서울특별시': 1,
  '인천': 2, '인천광역시': 2,
  '대전': 3, '대전광역시': 3,
  '대구': 4, '대구광역시': 4,
  '광주': 5, '광주광역시': 5,
  '부산': 6, '부산광역시': 6,
  '울산': 7, '울산광역시': 7,
  '세종': 8, '세종특별자치시': 8,
  '경기': 31, '경기도': 31,
  '강원': 32, '강원도': 32, '강원특별자치도': 32,
  '충북': 33, '충청북도': 33,
  '충남': 34, '충청남도': 34,
  '경북': 35, '경상북도': 35,
  '경남': 36, '경상남도': 36,
  '전북': 37, '전라북도': 37, '전북특별자치도': 37,
  '전남': 38, '전라남도': 38,
  '제주': 39, '제주도': 39, '제주특별자치도': 39, '제주시': 39, '서귀포': 39, '서귀포시': 39
};

// contentTypeId → 앱 카테고리 (12 관광지, 14 문화시설, 15 축제/공연/행사, 25 여행코스, 28 레포츠, 32 숙박, 38 쇼핑, 39 음식점)
const CATEGORY_BY_TYPE = {
  12: '관광지', 14: '관광지', 15: '관광지', 25: '관광지', 28: '체험', 32: '숙소', 38: '관광지', 39: '음식점'
};
const CAFE_RE = /카페|커피|찻집|티하우스|베이커리|제과|디저트|브런치/;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  for (let i = 0; i < ALLOWED_ORIGIN_PATTERNS.length; i++) {
    if (ALLOWED_ORIGIN_PATTERNS[i].test(origin)) return true;
  }
  return false;
}

function applyCors(req, res) {
  const headers = (req && req.headers) || {};
  const origin = headers.origin || headers.Origin || '';
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Vary', 'Origin');
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  return origin;
}

function sendJson(res, status, payload, cacheControl) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl || 'no-store');
  res.end(JSON.stringify(payload));
}

function sv(v) {
  if (Array.isArray(v)) v = v[0];
  if (v === undefined || v === null) return '';
  return String(v).trim();
}

function getQuery(req) {
  if (req && req.query && typeof req.query === 'object') return req.query;
  const out = {};
  try {
    const u = new URL(req && req.url ? req.url : '/', 'http://localhost');
    u.searchParams.forEach(function (v, k) { out[k] = v; });
  } catch (e) { /* ignore */ }
  return out;
}

function pickInt(v, fallback, min, max) {
  const n = Number(sv(v));
  if (!isFinite(n)) return fallback;
  const r = Math.round(n);
  if (r < min) return min;
  if (r > max) return max;
  return r;
}

function categoryOf(contentTypeId, title, cat3) {
  const t = Number(contentTypeId) || 0;
  if (t === 39) {
    if (cat3 === 'A05020900' || CAFE_RE.test(String(title || ''))) return '카페';
    return '음식점';
  }
  return CATEGORY_BY_TYPE[t] || '관광지';
}

// TourAPI에는 실내/야외 구분 필드가 없으므로, contentTypeId로 명확히 추정되는 경우만 true.
// 그 외(관광지·레포츠·축제 등)는 추정 불가로 null을 돌려줍니다.
function inferIndoor(contentTypeId) {
  const t = Number(contentTypeId) || 0;
  if (t === 14 || t === 32 || t === 39) return true; // 문화시설·숙박·음식점 = 실내 위주 단순 추정
  return null;
}

function normalizeItem(it, regionLabel) {
  if (!it) return null;
  const cid = sv(it.contentid);
  const title = sv(it.title);
  if (!cid || !title) return null;
  const ctype = Number(sv(it.contenttypeid)) || null;
  const lat = Number(sv(it.mapy));
  const lng = Number(sv(it.mapx));
  const addr = [sv(it.addr1), sv(it.addr2)].filter(Boolean).join(' ').trim();
  return {
    dataSource: 'tourapi',
    id: 'tourapi-' + cid,
    contentId: cid,
    contentTypeId: ctype,
    name: title,
    category: categoryOf(ctype, title, sv(it.cat3)),
    lat: isFinite(lat) && lat !== 0 ? lat : null,
    lng: isFinite(lng) && lng !== 0 ? lng : null,
    address: addr,
    tel: sv(it.tel),
    image: sv(it.firstimage) || sv(it.firstimage2),
    isIndoor: inferIndoor(ctype),
    region: regionLabel || '',
    cat1: sv(it.cat1),
    cat2: sv(it.cat2),
    cat3: sv(it.cat3),
    zipcode: sv(it.zipcode),
    modifiedTime: sv(it.modifiedtime)
  };
}

function unwrapTourResponse(data) {
  const resp = data && data.response;
  if (!resp) return { error: 'INVALID_UPSTREAM_RESPONSE' };
  const header = resp.header || {};
  const code = sv(header.resultCode);
  if (code !== '0000' && code !== '00') {
    return { error: 'TOURAPI_UPSTREAM_ERROR', upstreamResultCode: code, upstreamMessage: sv(header.resultMsg) };
  }
  const body = resp.body || {};
  let items = body.items;
  if (items && !Array.isArray(items)) items = items.item;
  if (!items) items = [];
  if (!Array.isArray(items)) items = [items];
  return {
    items: items,
    totalCount: Number(body.totalCount) || items.length,
    pageNo: Number(body.pageNo) || 1,
    numOfRows: Number(body.numOfRows) || items.length
  };
}

function buildUpstreamUrl(endpoint, serviceKey, common, params) {
  const sp = new URLSearchParams();
  sp.set('MobileOS', 'ETC');
  sp.set('MobileApp', 'DDalkakTravel');
  sp.set('_type', 'json');
  sp.set('numOfRows', String(common.numOfRows));
  sp.set('pageNo', String(common.pageNo));
  const keys = Object.keys(params);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') sp.set(k, String(params[k]));
  }
  // data.go.kr 인증키는 "Encoding" 키(% 포함)와 "Decoding" 키 둘 다 그대로 쓸 수 있게 처리
  const k = String(serviceKey || '').trim();
  const keyPart = k.indexOf('%') >= 0 ? 'serviceKey=' + k : 'serviceKey=' + encodeURIComponent(k);
  return KOR_BASE + '/' + endpoint + '?' + keyPart + '&' + sp.toString();
}

function fetchJson(url) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, UPSTREAM_TIMEOUT_MS);
  const opts = { method: 'GET', headers: { Accept: 'application/json' } };
  if (ctrl) opts.signal = ctrl.signal;
  return Promise.resolve().then(function () { return fetch(url, opts); }).then(function (res) {
    return res.text().then(function (txt) {
      clearTimeout(timer);
      let data = null;
      try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
      return { status: res.status, ok: res.ok, data: data };
    });
  }).catch(function (err) {
    clearTimeout(timer);
    throw err;
  });
}

module.exports = function handler(req, res) {
  const origin = applyCors(req, res);
  const method = String((req && req.method) || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }
  if (method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: 'GET만 지원합니다.' }, 'no-store');
    return;
  }

  const serviceKey = process.env.TOURAPI_KEY;
  if (!serviceKey || !String(serviceKey).trim()) {
    // 키 미설정은 정직하게 503으로 알리고, 캐시하지 않습니다. (프론트는 샘플 데이터로 폴백)
    sendJson(res, 503, {
      error: 'TOURAPI_KEY_NOT_CONFIGURED',
      message: 'Vercel 환경변수 TOURAPI_KEY가 설정되지 않았습니다. api/README.md의 3단계 안내를 확인하세요.'
    }, 'no-store');
    return;
  }

  const q = getQuery(req);
  const keyword = sv(q.keyword);
  const regionLabel = sv(q.region);
  let areaCode = sv(q.areaCode);
  if (!areaCode && regionLabel && REGION_AREA_CODES[regionLabel]) areaCode = String(REGION_AREA_CODES[regionLabel]);
  const sigunguCode = sv(q.sigunguCode);
  const contentTypeId = sv(q.contentTypeId);
  const mapX = sv(q.mapX);
  const mapY = sv(q.mapY);
  const radius = sv(q.radius);
  const arrange = sv(q.arrange);
  const numOfRows = pickInt(q.numOfRows, 24, 1, 100);
  const pageNo = pickInt(q.pageNo, 1, 1, 1000);

  let endpoint = '';
  const params = {};
  if (keyword) {
    endpoint = 'searchKeyword2';
    params.keyword = keyword;
    if (areaCode) params.areaCode = areaCode;
    if (sigunguCode) params.sigunguCode = sigunguCode;
    if (contentTypeId) params.contentTypeId = contentTypeId;
    params.arrange = arrange || 'C';
  } else if (mapX && mapY) {
    endpoint = 'locationBasedList2';
    params.mapX = mapX;
    params.mapY = mapY;
    params.radius = radius || '3000';
    if (contentTypeId) params.contentTypeId = contentTypeId;
    params.arrange = arrange || 'E';
  } else if (areaCode) {
    endpoint = 'areaBasedList2';
    params.areaCode = areaCode;
    if (sigunguCode) params.sigunguCode = sigunguCode;
    if (contentTypeId) params.contentTypeId = contentTypeId;
    params.arrange = arrange || 'C';
  } else {
    sendJson(res, 400, {
      error: 'QUERY_REQUIRED',
      message: 'keyword, areaCode(또는 region), mapX·mapY 중 하나 이상이 필요합니다.'
    }, 'no-store');
    return;
  }

  const upstreamUrl = buildUpstreamUrl(endpoint, serviceKey, { numOfRows: numOfRows, pageNo: pageNo }, params);

  fetchJson(upstreamUrl).then(function (up) {
    if (!up.ok || !up.data) {
      sendJson(res, 502, {
        error: 'TOURAPI_HTTP_ERROR',
        status: up.status,
        message: '한국관광공사 TourAPI 호출에 실패했습니다.'
      }, 'no-store');
      return;
    }
    const parsed = unwrapTourResponse(up.data);
    if (parsed.error) {
      sendJson(res, 502, {
        error: parsed.error,
        upstreamResultCode: parsed.upstreamResultCode || '',
        upstreamMessage: parsed.upstreamMessage || '',
        message: 'TourAPI가 오류를 반환했습니다. 서비스키 승인 상태와 호출 한도를 확인하세요.'
      }, 'no-store');
      return;
    }
    const items = parsed.items.map(function (it) { return normalizeItem(it, regionLabel); }).filter(Boolean);
    sendJson(res, 200, {
      source: 'tourapi',
      endpoint: endpoint,
      region: regionLabel,
      query: params,
      pageNo: parsed.pageNo || pageNo,
      numOfRows: parsed.numOfRows || numOfRows,
      totalCount: parsed.totalCount,
      itemCount: items.length,
      fetchedAt: new Date().toISOString(),
      items: items
    }, CACHE_OK);
  }).catch(function (err) {
    const aborted = err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')));
    sendJson(res, aborted ? 504 : 502, {
      error: aborted ? 'TOURAPI_TIMEOUT' : 'TOURAPI_FETCH_FAILED',
      message: 'TourAPI 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.'
    }, 'no-store');
  });
};

// 로컬 테스트용 내부 함수 노출 (Vercel 라우팅과 무관)
module.exports.__test = {
  normalizeItem: normalizeItem,
  categoryOf: categoryOf,
  inferIndoor: inferIndoor,
  unwrapTourResponse: unwrapTourResponse,
  buildUpstreamUrl: buildUpstreamUrl,
  isAllowedOrigin: isAllowedOrigin,
  REGION_AREA_CODES: REGION_AREA_CODES
};
