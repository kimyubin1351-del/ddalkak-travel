// ============================================================
// 딸깍여행 — STEP 5: /api/tourapi/detail (Vercel Serverless Function)
// ------------------------------------------------------------
// contentId / contentTypeId 로 KorService2 detailCommon2 + detailIntro2 조회
//   → 운영시간·휴무일·입장료·주차·홈페이지·예약 등 정규화
//   - process.env.TOURAPI_KEY 만 사용 (응답에 키를 절대 노출하지 않음)
//   - 키 미설정 → 503 { error: 'TOURAPI_KEY_NOT_CONFIGURED' } (no-store)
//   - 성공(200) → Cache-Control: public, s-maxage=604800, stale-while-revalidate=86400
// ============================================================

'use strict';

const KOR_BASE = 'https://apis.data.go.kr/B551011/KorService2';
const UPSTREAM_TIMEOUT_MS = 8000;
const CACHE_OK = 'public, s-maxage=604800, stale-while-revalidate=86400';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/kimyubin1351-del\.github\.io$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i
];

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

// HTML 태그를 걷어내고 읽기 좋은 한 줄 텍스트로 만듭니다. (<br>은 공백으로)
function plainText(s) {
  return sv(s)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, '\'')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractUrl(s) {
  const raw = sv(s);
  if (!raw) return '';
  const m = raw.match(/href\s*=\s*["']([^"']+)["']/i);
  const url = m ? m[1] : (/^https?:\/\//i.test(raw) ? raw : '');
  return url ? url.trim() : '';
}

function pickText(obj, keys) {
  for (let i = 0; i < keys.length; i++) {
    const v = plainText(obj[keys[i]]);
    if (v) return v;
  }
  return '';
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
  return { items: items };
}

function buildUpstreamUrl(endpoint, serviceKey, params) {
  const sp = new URLSearchParams();
  sp.set('MobileOS', 'ETC');
  sp.set('MobileApp', 'DDalkakTravel');
  sp.set('_type', 'json');
  sp.set('numOfRows', '10');
  sp.set('pageNo', '1');
  const keys = Object.keys(params);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') sp.set(k, String(params[k]));
  }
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

function normalizeCommon(item) {
  const it = item || {};
  const lat = Number(sv(it.mapy));
  const lng = Number(sv(it.mapx));
  return {
    contentId: sv(it.contentid),
    contentTypeId: Number(sv(it.contenttypeid)) || null,
    title: sv(it.title),
    homepage: plainText(it.homepage),
    homepageUrl: extractUrl(it.homepage),
    tel: sv(it.tel),
    telName: sv(it.telname),
    address: [sv(it.addr1), sv(it.addr2)].filter(Boolean).join(' ').trim(),
    zipcode: sv(it.zipcode),
    lat: isFinite(lat) && lat !== 0 ? lat : null,
    lng: isFinite(lng) && lng !== 0 ? lng : null,
    areaCode: sv(it.areacode),
    sigunguCode: sv(it.sigungu),
    cat1: sv(it.cat1),
    cat2: sv(it.cat2),
    cat3: sv(it.cat3),
    image: sv(it.firstimage),
    image2: sv(it.firstimage2),
    overview: plainText(it.overview),
    modifiedTime: sv(it.modifiedtime)
  };
}

function normalizeIntro(introItem, contentTypeId) {
  const it = introItem || {};
  const checkIn = pickText(it, ['checkintime']);
  const checkOut = pickText(it, ['checkouttime']);
  let hours = pickText(it, ['usetime', 'opentimefood', 'opentime', 'usetimeculture', 'usetimeleports', 'usetimefestival', 'playtime']);
  if (!hours && (checkIn || checkOut)) {
    hours = [checkIn ? '체크인 ' + checkIn : '', checkOut ? '체크아웃 ' + checkOut : ''].filter(Boolean).join(' · ');
  }
  const eventStart = pickText(it, ['eventstartdate']);
  const eventEnd = pickText(it, ['eventenddate']);
  const eventPeriod = (eventStart || eventEnd) ? (eventStart + ' ~ ' + eventEnd).trim() : '';
  const firstMenu = pickText(it, ['firstmenu', 'treatmenu']);
  const rawText = {};
  const keys = Object.keys(it);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = String(it[k] === undefined || it[k] === null ? '' : it[k]).trim();
    if (v) rawText[k] = v;
  }
  return {
    contentTypeId: Number(contentTypeId) || null,
    hours: hours,
    checkIn: checkIn,
    checkOut: checkOut,
    restDate: pickText(it, ['restdate', 'restdatefood', 'restdateculture', 'restdateleports', 'restdateshopping']),
    admission: pickText(it, ['usefee', 'admission']),
    parking: pickText(it, ['parking', 'parkingfood', 'parkinglodging', 'parkingculture', 'parkingleports', 'parkingshopping']),
    infoCenter: pickText(it, ['infocenter', 'infocenterfood', 'infocenterlodging', 'infocenterculture', 'infocenterleports', 'infocentershopping']),
    reservation: pickText(it, ['reservationurl', 'reserveurl', 'reservationfood', 'reservationlodging']),
    firstMenu: firstMenu,
    eventPeriod: eventPeriod,
    raw: rawText
  };
}

module.exports = function handler(req, res) {
  applyCors(req, res);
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
    sendJson(res, 503, {
      error: 'TOURAPI_KEY_NOT_CONFIGURED',
      message: 'Vercel 환경변수 TOURAPI_KEY가 설정되지 않았습니다. api/README.md의 3단계 안내를 확인하세요.'
    }, 'no-store');
    return;
  }

  const q = getQuery(req);
  const contentId = sv(q.contentId);
  const contentTypeId = sv(q.contentTypeId);
  if (!/^\d+$/.test(contentId)) {
    sendJson(res, 400, { error: 'CONTENT_ID_REQUIRED', message: 'contentId(숫자) 파라미터가 필요합니다.' }, 'no-store');
    return;
  }

  const commonUrl = buildUpstreamUrl('detailCommon2', serviceKey, {
    contentId: contentId,
    contentTypeId: contentTypeId,
    defaultYN: 'Y',
    firstImageYN: 'Y',
    areacodeYN: 'Y',
    catcodeYN: 'Y',
    addrinfoYN: 'Y',
    mapinfoYN: 'Y',
    overviewYN: 'Y'
  });

  fetchJson(commonUrl).then(function (up) {
    if (!up.ok || !up.data) {
      sendJson(res, 502, { error: 'TOURAPI_HTTP_ERROR', status: up.status, message: 'TourAPI detailCommon2 호출에 실패했습니다.' }, 'no-store');
      return null;
    }
    const parsed = unwrapTourResponse(up.data);
    if (parsed.error) {
      sendJson(res, 502, {
        error: parsed.error, upstreamResultCode: parsed.upstreamResultCode || '', upstreamMessage: parsed.upstreamMessage || '',
        message: 'TourAPI가 오류를 반환했습니다.'
      }, 'no-store');
      return null;
    }
    const commonItem = parsed.items[0];
    if (!commonItem) {
      sendJson(res, 404, { error: 'CONTENT_NOT_FOUND', message: '해당 contentId의 관광정보를 찾지 못했습니다.' }, 'no-store');
      return null;
    }
    const common = normalizeCommon(commonItem);
    const introTypeId = contentTypeId || (common.contentTypeId ? String(common.contentTypeId) : '');
    if (!introTypeId) {
      sendJson(res, 200, {
        source: 'tourapi', contentId: contentId, contentTypeId: common.contentTypeId,
        common: common, intro: null, introNotice: 'contentTypeId가 없어 detailIntro2를 조회하지 않았습니다.',
        hours: '', checkIn: '', checkOut: '', restDate: '', admission: '', parking: '', infoCenter: '', reservation: '', firstMenu: '', eventPeriod: '',
        homepage: common.homepage, homepageUrl: common.homepageUrl, fetchedAt: new Date().toISOString()
      }, CACHE_OK);
      return null;
    }

    const introUrl = buildUpstreamUrl('detailIntro2', serviceKey, {
      contentId: contentId,
      contentTypeId: introTypeId
    });
    return fetchJson(introUrl).then(function (up2) {
      let introItem = null;
      let introNotice = '';
      if (!up2.ok || !up2.data) {
        introNotice = 'detailIntro2 호출 실패 (공통 정보만 제공)';
      } else {
        const p2 = unwrapTourResponse(up2.data);
        if (p2.error) introNotice = 'detailIntro2 오류: ' + (p2.upstreamMessage || p2.upstreamResultCode || '');
        else introItem = p2.items[0] || null;
      }
      const intro = introItem ? normalizeIntro(introItem, introTypeId) : null;
      const body = {
        source: 'tourapi',
        contentId: contentId,
        contentTypeId: introTypeId,
        common: common,
        intro: intro,
        introNotice: introNotice,
        hours: intro ? intro.hours : '',
        checkIn: intro ? intro.checkIn : '',
        checkOut: intro ? intro.checkOut : '',
        restDate: intro ? intro.restDate : '',
        admission: intro ? intro.admission : '',
        parking: intro ? intro.parking : '',
        infoCenter: intro ? intro.infoCenter : '',
        reservation: intro ? intro.reservation : '',
        firstMenu: intro ? intro.firstMenu : '',
        eventPeriod: intro ? intro.eventPeriod : '',
        homepage: common.homepage,
        homepageUrl: common.homepageUrl,
        fetchedAt: new Date().toISOString()
      };
      sendJson(res, 200, body, CACHE_OK);
    });
  }).catch(function (err) {
    const aborted = err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')));
    sendJson(res, aborted ? 504 : 502, {
      error: aborted ? 'TOURAPI_TIMEOUT' : 'TOURAPI_FETCH_FAILED',
      message: 'TourAPI 서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.'
    }, 'no-store');
  });
};

module.exports.__test = {
  normalizeCommon: normalizeCommon,
  normalizeIntro: normalizeIntro,
  unwrapTourResponse: unwrapTourResponse,
  buildUpstreamUrl: buildUpstreamUrl,
  extractUrl: extractUrl,
  plainText: plainText
};
