// ============================================================
// 딸깍여행 V2.0 — 일정 플래너 (규칙 기반, Phase 1)
// ------------------------------------------------------------
// · 제주·부산·경주·여수·강릉: 샘플 장소 풀에서 콘셉트별 일정을 조립하고
//   Haversine 거리(도로계수 1.28)로 이동 거리·시간을, 샘플 단가로 비용을 계산합니다.
// · 그 외 지역: 실제 없는 가게를 지어내지 않고 "정보 확인 필요" 템플릿 슬롯으로
//   구조 미리보기 모드 일정을 만듭니다.
// · 비 오는 날 실내 보기(수동 미리보기)와 장소 교체 시 전체를 재계산합니다.
// ============================================================

import { CONCEPTS, CONCEPT_ORDER, REGIONS, SLOT_LABELS, DATA_SOURCE, getLodgingTag } from '../data/sampleData.js';
import * as dp from './dataProvider.js';
import { scorePlan } from './scoring.js';

export const MAX_TRIP_DAYS = 10;

const SLOT_MIN_START = {
  morning: 9 * 60 + 30,
  lunch: 12 * 60,
  afternoon: 14 * 60,
  cafe: 16 * 60,
  dinner: 18 * 60,
  night: 19 * 60 + 30,
  stay: 15 * 60
};

const PACE_SLOTS = {
  relaxed: ['morning', 'lunch', 'afternoon', 'dinner'],
  balanced: ['morning', 'lunch', 'afternoon', 'cafe', 'dinner'],
  packed: ['morning', 'lunch', 'afternoon', 'cafe', 'dinner', 'night']
};

const PACE_LABELS = { relaxed: '여유', balanced: '보통', packed: '알찬', auto: '콘셉트 맞춤' };

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// ---------- 입력 기본값 ----------
export function defaultInput() {
  return {
    origin: '목포',
    destination: '',
    startDate: '',
    endDate: '',
    adults: 2,
    children: 0,
    budget: 1000000,
    companion: '커플',
    transport: 'car',
    styles: [],
    lodgingStyle: 'any',
    foodPref: ['아무거나'],
    pace: 'auto',
    special: ''
  };
}

export function defaultChecklist() {
  return [
    { id: 'chk-1', text: '신분증 · 운전면허증', checked: false, custom: false },
    { id: 'chk-2', text: '충전기 · 보조배터리', checked: false, custom: false },
    { id: 'chk-3', text: '세면도구 · 상비약', checked: false, custom: false },
    { id: 'chk-4', text: '편한 신발 · 겉옷', checked: false, custom: false },
    { id: 'chk-5', text: '예약 확인서 · 예약번호', checked: false, custom: false },
    { id: 'chk-6', text: '현금 · 카드', checked: false, custom: false }
  ];
}

// ---------- 날짜 유틸 ----------
export function pad2(n) { return n < 10 ? '0' + n : String(n); }

export function parseDateStr(s) {
  const p = String(s || '').split('-');
  if (p.length !== 3) return null;
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  if (isNaN(d.getTime())) return null;
  return d;
}

export function toDateStr(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

export function addDaysStr(dateStr, n) {
  const d = parseDateStr(dateStr);
  if (!d) return '';
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function diffDays(startStr, endStr) {
  const a = parseDateStr(startStr);
  const b = parseDateStr(endStr);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function enumerateDates(startStr, endStr) {
  const s = parseDateStr(startStr);
  const e = parseDateStr(endStr);
  const out = [];
  if (!s) return out;
  if (!e || e < s) { out.push(toDateStr(s)); return out; }
  const cur = new Date(s.getTime());
  let guard = 0;
  while (cur <= e && guard < 31) {
    out.push(toDateStr(cur));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return out;
}

export function formatDateKR(dateStr) {
  const d = parseDateStr(dateStr);
  if (!d) return '';
  return (d.getMonth() + 1) + '.' + d.getDate() + '(' + WEEKDAYS[d.getDay()] + ')';
}

export function tripLengthLabel(trip) {
  if (!trip) return '';
  return trip.nights > 0 ? trip.nights + '박 ' + trip.days + '일' : '당일 (' + trip.days + '일)';
}

// ---------- 공통 계산 유틸 ----------
export function totalPeople(input) {
  const a = Number(input && input.adults) || 0;
  const c = Number(input && input.children) || 0;
  return Math.max(1, a + c);
}

export function hasCoords(p) {
  return !!(p && typeof p.lat === 'number' && typeof p.lng === 'number' && !isNaN(p.lat) && !isNaN(p.lng));
}

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = function (deg) { return (deg * Math.PI) / 180; };
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatTime(mins) {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return pad2(h) + ':' + pad2(m);
}

function round1000(n) { return Math.round(n / 1000) * 1000; }
function round1(n) { return Math.round(n * 10) / 10; }

function timeToMin(str) {
  const p = String(str || '00:00').split(':');
  return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0);
}

// ---------- 플랜 이름 ----------
function buildPlanName(destName, conceptLabel, trip) {
  const len = trip.nights > 0 ? trip.nights + '박 ' + trip.days + '일' : '당일치기';
  return destName + ' ' + conceptLabel + ' ' + len;
}

function resolvePace(conceptKey, input) {
  if (input && input.pace && input.pace !== 'auto' && PACE_SLOTS[input.pace]) return input.pace;
  return CONCEPTS[conceptKey].pace;
}

export function getPlanPace(plan, trip) {
  return resolvePace(plan.concept, trip.input);
}

export function getPlanPaceLabel(plan, trip) {
  return PACE_LABELS[getPlanPace(plan, trip)] || '보통';
}

function getDaySlots(dayNumber, totalDays, pace) {
  let slots = PACE_SLOTS[pace].slice();
  const isLast = totalDays > 1 && dayNumber === totalDays;
  if (isLast || totalDays === 1) {
    slots = slots.filter(function (s) { return s !== 'dinner' && s !== 'night'; });
  }
  return slots;
}

// ---------- 장소 선택 ----------
function pickLodging(regionPlaces, conceptKey, input) {
  const stays = regionPlaces.filter(function (p) { return p.category === '숙소'; });
  if (!stays.length) return null;
  let wantTag = '';
  if (input && input.lodgingStyle && input.lodgingStyle !== 'any') wantTag = input.lodgingStyle;
  else wantTag = CONCEPTS[conceptKey].lodgingTag;
  let match = stays.filter(function (p) { return getLodgingTag(p) === wantTag; });
  if (!match.length) match = stays.slice();
  match.sort(function (a, b) {
    const sa = (a.concepts && a.concepts[conceptKey]) || 0;
    const sb = (b.concepts && b.concepts[conceptKey]) || 0;
    return sb - sa;
  });
  return match[0];
}

function foodBonus(place, input) {
  const prefs = (input && input.foodPref) || [];
  let bonus = 0;
  for (let i = 0; i < prefs.length; i++) {
    if (prefs[i] === '아무거나') continue;
    if (place.tags && place.tags.indexOf(prefs[i]) >= 0) bonus += 6;
  }
  return Math.min(bonus, 8);
}

function pickPlaceForSlot(regionPlaces, slot, conceptKey, usedSet, dayNumber, input, slotIndex, anchor) {
  const all = regionPlaces.filter(function (p) {
    return p.category !== '숙소' && p.slots.indexOf(slot) >= 0;
  });
  let cands = all.filter(function (p) { return !usedSet[p.id]; });
  if (!cands.length) cands = all.slice();
  if (!cands.length) return null;

  const isFoodSlot = (slot === 'lunch' || slot === 'dinner' || slot === 'cafe');
  const styles = (input && input.styles) || [];

  function weight(p) {
    let s = ((p.concepts && p.concepts[conceptKey]) || 0) * 10;
    if (isFoodSlot) s += foodBonus(p, input);
    if (styles.indexOf('미식') >= 0 && (p.category === '음식점' || p.category === '카페')) s += 2;
    if (styles.indexOf('액티비티') >= 0 && (p.category === '체험' || (p.tags && p.tags.indexOf('액티비티') >= 0))) s += 2;
    if (styles.indexOf('휴식') >= 0 && p.category === '카페') s += 2;
    // 동선 효율: 직전 장소(또는 숙소)에서 가까울수록 높은 가산점
    if (anchor && hasCoords(anchor) && hasCoords(p)) {
      const km = haversineKm(anchor, p) * 1.28;
      s += Math.round(36 * Math.exp(-km / 18));
    }
    return s;
  }

  cands.sort(function (a, b) {
    return weight(b) - weight(a) || a.id.localeCompare(b.id);
  });
  const top = weight(cands[0]);
  const pool = cands.filter(function (p) { return weight(p) >= top - 8; });
  const idx = ((dayNumber - 1) * 2 + slotIndex) % pool.length;
  const chosen = pool[idx];
  usedSet[chosen.id] = true;
  return chosen;
}

// ---------- 샘플 지역 플랜 생성 ----------
function buildSamplePlan(trip, regionKey, conceptKey) {
  const concept = CONCEPTS[conceptKey];
  const region = REGIONS[regionKey];
  const regionPlaces = dp.getRegionPlaces(regionKey);
  const input = trip.input;
  const pace = resolvePace(conceptKey, input);
  const nights = trip.nights;
  const lodging = nights > 0 ? pickLodging(regionPlaces, conceptKey, input) : null;
  const usedSet = {};

  const plan = {
    id: 'plan-' + conceptKey,
    concept: conceptKey,
    name: buildPlanName(region.name, concept.label, trip),
    tagline: concept.tagline,
    description: concept.description,
    image: concept.image,
    recommendedFor: concept.recommendedFor,
    dataMode: 'sample',
    // STEP 5: 프록시로 받은 TourAPI 실데이터로 일정을 만들면 'tourapi' (좌표·동선 계산은 sample과 동일)
    liveSource: (regionPlaces.length && regionPlaces[0].dataSource === DATA_SOURCE.TOURAPI) ? DATA_SOURCE.TOURAPI : DATA_SOURCE.SAMPLE,
    regionKey: regionKey,
    lodgingId: lodging ? lodging.id : null,
    isRainyPreview: false,
    rainyCount: 0,
    templatePlaces: {},
    days: []
  };

  for (let d = 1; d <= trip.days; d++) {
    const slots = getDaySlots(d, trip.days, pace);
    const dayObj = { day: d, date: trip.dates[d - 1] || null, items: [] };
    let seq = 0;
    // 첫 장소는 숙소(또는 지역 중심) 근처에서 시작하고, 다음 장소는 직전 장소 근처에서 고릅니다.
    let anchor = lodging || (region.center ? { lat: region.center.lat, lng: region.center.lng } : null);
    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      const place = pickPlaceForSlot(regionPlaces, slot, conceptKey, usedSet, d, input, s, anchor);
      if (!place) continue;
      anchor = place;
      dayObj.items.push({
        id: 'it-' + d + '-' + seq,
        slot: slot,
        placeId: place.id,
        originalPlaceId: null,
        rainyReplaced: false,
        booked: false,
        bookingNumber: ''
      });
      seq++;
    }
    if (lodging && d <= nights) {
      dayObj.items.push({
        id: 'it-' + d + '-stay',
        slot: 'stay',
        placeId: lodging.id,
        originalPlaceId: null,
        rainyReplaced: false,
        booked: false,
        bookingNumber: ''
      });
    }
    plan.days.push(dayObj);
  }

  // 1일차 첫 장소가 'night' 전용(밤)으로 뽑히지 않도록: morning 슬롯은 morning 포함 장소만 있어 안전.
  recalculatePlan(plan, trip);

  // 알찬(packed) 코스에서 이동이 길어 22:30 이후로 밀리는 밤/카페 일정은 덜어내어 무리한 일정을 만들지 않습니다.
  for (let pass = 0; pass < 4; pass++) {
    let removed = false;
    for (let di = 0; di < plan.days.length; di++) {
      const day = plan.days[di];
      let stayStart = null;
      let lastNonStayIdx = -1;
      for (let ii = 0; ii < day.items.length; ii++) {
        if (day.items[ii].slot === 'stay') stayStart = timeToMin(day.items[ii].startTime);
        else lastNonStayIdx = ii;
      }
      if (stayStart === null || lastNonStayIdx < 0) continue;
      if (stayStart >= 22 * 60 + 30) {
        // 마지막 비숙박 항목(밤/카페)이 밀림의 원인이면 하나씩 덜어냄
        for (let jj = lastNonStayIdx; jj >= 0; jj--) {
          const slot = day.items[jj].slot;
          if (slot === 'night' || slot === 'cafe') {
            day.items.splice(jj, 1);
            removed = true;
            break;
          }
        }
      }
    }
    if (!removed) break;
    recalculatePlan(plan, trip);
  }
  return plan;
}

// ---------- 템플릿(미연동 지역) 플랜 생성 ----------
function addTemplatePlace(plan, id, name, category, slots, price, durationMin, indoor, bookingRequired, bookingNote, destName, concepts) {
  const p = {
    id: id,
    region: 'custom',
    name: name,
    category: category,
    tag: '',
    slots: slots,
    lat: null,
    lng: null,
    address: '지역 정보 미연동 (' + destName + ') — TourAPI 연동 후 표시',
    desc: 'TourAPI 연동 전이라 실제 장소를 안내할 수 없습니다. 표시된 금액은 일반 평균 기준 추정치입니다.',
    durationMin: durationMin,
    price: price,
    priceUnit: category === '숙소' ? 'perNight' : 'perPerson',
    priceNote: category === '숙소' ? '2인 1객실 · 1박 추정' : '1인 추정',
    indoor: indoor,
    bookingRequired: bookingRequired,
    bookingNote: bookingNote,
    tags: [],
    concepts: { healing: concepts[0], gourmet: concepts[1], activity: concepts[2] },
    dataSource: DATA_SOURCE.PLACEHOLDER,
    verified: false,
    needsCheck: true,
    rainyAlternativeId: null,
    searchQuery: destName + ' ' + category
  };
  plan.templatePlaces[id] = p;
  return p;
}

function buildTemplatePlan(trip, conceptKey) {
  const concept = CONCEPTS[conceptKey];
  const input = trip.input;
  const pace = resolvePace(conceptKey, input);
  const dest = String(input.destination || '').trim() || '여행지';

  const plan = {
    id: 'plan-' + conceptKey,
    concept: conceptKey,
    name: buildPlanName(dest, concept.label, trip),
    tagline: concept.tagline,
    description: concept.description,
    image: concept.image,
    recommendedFor: concept.recommendedFor,
    dataMode: 'template',
    regionKey: null,
    lodgingId: null,
    isRainyPreview: false,
    rainyCount: 0,
    templatePlaces: {},
    days: []
  };

  const note = '정보 확인 필요 — TourAPI 연동 후 확정';

  for (let d = 1; d <= trip.days; d++) {
    const slots = getDaySlots(d, trip.days, pace);
    const dayObj = { day: d, date: trip.dates[d - 1] || null, items: [] };
    let seq = 0;
    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      let category = '관광지';
      let price = 5000;
      let dur = 90;
      let indoor = false;
      if (slot === 'lunch') { category = '음식점'; price = 15000; dur = 70; indoor = true; }
      else if (slot === 'dinner') { category = '음식점'; price = 30000; dur = 90; indoor = true; }
      else if (slot === 'cafe') { category = '카페'; price = 9000; dur = 60; indoor = true; }
      else if (slot === 'night') { category = '관광지'; price = 0; dur = 60; indoor = false; }
      else { indoor = (slot === 'afternoon' && d % 2 === 0); }

      const label = SLOT_LABELS[slot] || slot;
      const id = 'tpl-' + d + '-' + slot;
      const place = addTemplatePlace(
        plan, id,
        label + ' ' + category + ' 슬롯 (' + d + '일차 · ' + (indoor ? '실내' : '야외') + ') — 정보 확인 필요',
        category, [slot], price, dur, indoor, false, note, dest, [3, 3, 3]
      );
      if (!indoor && category === '관광지') {
        const altId = id + '-rain';
        addTemplatePlace(
          plan, altId,
          label + ' ' + category + ' 슬롯 (' + d + '일차 · 실내 대체) — 정보 확인 필요',
          category, [slot], price, dur, true, false, note, dest, [3, 3, 3]
        );
        place.rainyAlternativeId = altId;
      }
      dayObj.items.push({
        id: 'it-' + d + '-' + seq,
        slot: slot,
        placeId: id,
        originalPlaceId: null,
        rainyReplaced: false,
        booked: false,
        bookingNumber: ''
      });
      seq++;
    }
    if (d <= trip.nights) {
      const stayId = 'tpl-' + d + '-stay';
      addTemplatePlace(
        plan, stayId,
        d + '일차 숙소 슬롯 — 정보 확인 필요',
        '숙소', ['stay'], 150000, 0, true, true,
        '숙소 예약은 TourAPI·제휴 연동 후 안내됩니다', dest, [3, 3, 3]
      );
      dayObj.items.push({
        id: 'it-' + d + '-stay',
        slot: 'stay',
        placeId: stayId,
        originalPlaceId: null,
        rainyReplaced: false,
        booked: false,
        bookingNumber: ''
      });
    }
    plan.days.push(dayObj);
  }

  recalculatePlan(plan, trip);
  return plan;
}

// ---------- 날씨 대체 후보 ----------
export function getWeatherAlt(plan, place, slot) {
  if (!place || place.indoor || place.category === '숙소') return null;
  if (place.dataSource === DATA_SOURCE.PLACEHOLDER) {
    if (place.rainyAlternativeId && plan.templatePlaces && plan.templatePlaces[place.rainyAlternativeId]) {
      return plan.templatePlaces[place.rainyAlternativeId];
    }
    return null;
  }
  const pool = dp.getRegionPlaces(place.region).filter(function (p) {
    return p.id !== place.id && p.indoor && p.category !== '숙소' &&
      (p.category === '관광지' || p.category === '체험' || p.category === '카페');
  });
  if (!pool.length) return null;

  const used = {};
  for (let di = 0; di < plan.days.length; di++) {
    const its = plan.days[di].items;
    for (let ii = 0; ii < its.length; ii++) {
      if (its[ii].placeId) used[its[ii].placeId] = true;
      if (its[ii].originalPlaceId) used[its[ii].originalPlaceId] = true;
    }
  }
  const concept = plan.concept || 'healing';
  function scoreOf(p) {
    return ((p.concepts && p.concepts[concept]) || 0) * 10 + (p.slots.indexOf(slot) >= 0 ? 15 : 0);
  }
  let cands = pool.filter(function (p) { return p.slots.indexOf(slot) >= 0; });
  if (!cands.length) cands = pool;
  cands.sort(function (a, b) {
    const ua = used[a.id] ? 1 : 0;
    const ub = used[b.id] ? 1 : 0;
    if (ua !== ub) return ua - ub;
    return scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id);
  });
  return cands[0] || null;
}

// ---------- 교통비 추정 ----------
function estimateTransport(mode, totalKm, days, people, legs) {
  let cost = 0;
  if (mode === 'rental') {
    cost = days * 90000 + totalKm * 500 + 30000;
  } else if (mode === 'transit') {
    cost = Math.max(1, legs) * 1800 * people;
  } else if (mode === 'walk') {
    cost = days * 12000 + Math.max(0, totalKm - days * 5) * 1400;
  } else {
    // 'car' 자가용: 주유·통행료·주차
    cost = 50000 + totalKm * 650;
  }
  return round1000(cost);
}

// ---------- 전체 재계산 ----------
export function recalculatePlan(plan, trip) {
  const input = trip.input;
  const people = totalPeople(input);
  const rooms = Math.max(1, Math.ceil(people / 2));
  const categories = { lodging: 0, food: 0, transport: 0, admission: 0, activity: 0, misc: 0 };
  let totalDistanceKm = 0;
  let totalTravelMin = 0;
  let totalItems = 0;
  let bookedCost = 0;
  let outdoorCount = 0;
  let outdoorWithAltCount = 0;
  let bookingRequiredCount = 0;
  let bookingDoneCount = 0;
  let activityCount = 0;
  let legs = 0;
  const uniquePlaces = {};
  const daily = [];
  const summary = { lodging: '', foods: [], attractions: [] };
  const seenFoods = {};
  const seenAttrs = {};

  for (let di = 0; di < plan.days.length; di++) {
    const day = plan.days[di];
    let cursor = day.day === 1 ? 10 * 60 : 9 * 60 + 30;
    let prev = null;
    let dayDist = 0;
    let dayMin = 0;
    let dayCost = 0;
    let dayBooked = 0;

    for (let ii = 0; ii < day.items.length; ii++) {
      const item = day.items[ii];
      const place = dp.getPlace(plan, item.placeId);
      if (!place) {
        item.startTime = '--:--';
        item.cost = 0;
        item.travelKm = 0;
        item.travelMin = 0;
        item.durationMin = 0;
        continue;
      }
      const slotMin = SLOT_MIN_START[item.slot] !== undefined ? SLOT_MIN_START[item.slot] : 10 * 60;
      let km = 0;
      let tmin = 0;
      if (prev && hasCoords(prev) && hasCoords(place)) {
        km = round1(haversineKm(prev, place) * 1.28);
        tmin = Math.max(5, Math.round((km / 42) * 60 / 5) * 5);
      }
      let start = Math.max(cursor + tmin, slotMin);
      const duration = place.category === '숙소' ? 0 : (place.durationMin || 60);
      const cost = place.category === '숙소' ? place.price * rooms : place.price * people;

      item.travelKm = km;
      item.travelMin = tmin;
      item.startTime = formatTime(start);
      item.durationMin = duration;
      item.cost = cost;
      item.itemDataSource = place.dataSource;

      cursor = start + duration;
      if (ii > 0) {
        legs++;
        dayDist += km;
        dayMin += tmin;
        totalDistanceKm += km;
        totalTravelMin += tmin;
      }

      let cat = 'activity';
      if (place.category === '숙소') cat = 'lodging';
      else if (place.category === '음식점' || place.category === '카페') cat = 'food';
      else if (place.category === '관광지') cat = 'admission';
      else if (place.category === '체험') cat = 'activity';
      categories[cat] += cost;
      dayCost += cost;
      if (item.booked) { bookedCost += cost; dayBooked += cost; }
      totalItems++;

      if (place.category === '체험' || (place.tags && place.tags.indexOf('액티비티') >= 0)) activityCount++;

      if (place.category === '숙소' && !summary.lodging) summary.lodging = place.name;
      if ((place.category === '음식점' || place.category === '카페') && !seenFoods[place.id] && summary.foods.length < 4) {
        seenFoods[place.id] = true;
        summary.foods.push(place.name);
      }
      if ((place.category === '관광지' || place.category === '체험') && !seenAttrs[place.id] && summary.attractions.length < 4) {
        seenAttrs[place.id] = true;
        summary.attractions.push(place.name);
      }

      if (place.bookingRequired) {
        bookingRequiredCount++;
        if (item.booked) bookingDoneCount++;
      }
      if (!place.indoor && place.category !== '숙소') {
        outdoorCount++;
        if (getWeatherAlt(plan, place, item.slot)) outdoorWithAltCount++;
      }

      if (!uniquePlaces[place.id]) uniquePlaces[place.id] = place;
      prev = place;
    }

    daily.push({
      day: day.day,
      date: day.date,
      distanceKm: round1(dayDist),
      travelMin: dayMin,
      cost: dayCost,
      bookedCost: dayBooked
    });
  }

  const daysCount = Math.max(1, plan.days.length);
  const transportCost = estimateTransport(input.transport, totalDistanceKm, daysCount, people, legs);
  categories.transport = transportCost;
  const baseForMisc = categories.lodging + categories.food + categories.transport + categories.admission + categories.activity;
  categories.misc = round1000(baseForMisc * 0.08);
  const totalCost = baseForMisc + categories.misc;
  const perPersonCost = Math.round(totalCost / people);

  const budget = Number(input.budget) || 0;
  const isOverBudget = budget > 0 && totalCost > budget;
  const budgetDiff = budget > 0 ? budget - totalCost : null;

  // 콘셉트 가중치·검증 비율 (중복 없는 장소 기준)
  const ids = Object.keys(uniquePlaces);
  let conceptSum = 0;
  let verifiedCount = 0;
  for (let i = 0; i < ids.length; i++) {
    const p = uniquePlaces[ids[i]];
    conceptSum += (p.concepts && p.concepts[plan.concept]) || 0;
    if (p.dataSource === DATA_SOURCE.TOURAPI || p.dataSource === DATA_SOURCE.KAKAO ||
      p.dataSource === DATA_SOURCE.LLM_VERIFIED || p.dataSource === DATA_SOURCE.USER_ENTERED) {
      verifiedCount++;
    }
  }
  const placeCount = ids.length;
  const conceptAvg = placeCount > 0 ? conceptSum / placeCount : 0;

  const avgItemsPerDay = totalItems / daysCount;
  const avgTravelMinPerDay = totalTravelMin / daysCount;
  const avgDistancePerDay = totalDistanceKm / daysCount;

  // 피로도 (1~5)
  const activityShare = totalItems > 0 ? activityCount / totalItems : 0;
  const fatigueRaw = avgItemsPerDay * 0.8 + avgTravelMinPerDay / 60 + activityShare * 2;
  let fatigueScore = 3;
  let fatigueLabel = '보통';
  if (fatigueRaw < 3.5) { fatigueScore = 1; fatigueLabel = '매우 여유'; }
  else if (fatigueRaw < 5) { fatigueScore = 2; fatigueLabel = '여유'; }
  else if (fatigueRaw < 6.5) { fatigueScore = 3; fatigueLabel = '보통'; }
  else if (fatigueRaw < 8) { fatigueScore = 4; fatigueLabel = '높음'; }
  else { fatigueScore = 5; fatigueLabel = '매우 높음'; }

  const pace = resolvePace(plan.concept, input);

  plan.computed = {
    people: people,
    rooms: rooms,
    categories: categories,
    totalCost: totalCost,
    perPersonCost: perPersonCost,
    bookedCost: bookedCost,
    unbookedCost: totalCost - bookedCost,
    budget: budget,
    isOverBudget: isOverBudget,
    budgetDiff: budgetDiff,
    totalDistanceKm: round1(totalDistanceKm),
    totalTravelMin: totalTravelMin,
    totalItems: totalItems,
    avgItemsPerDay: avgItemsPerDay,
    avgTravelMinPerDay: avgTravelMinPerDay,
    avgDistancePerDay: avgDistancePerDay,
    daily: daily,
    fatigue: { score: fatigueScore, label: fatigueLabel },
    outdoorCount: outdoorCount,
    outdoorWithAltCount: outdoorWithAltCount,
    bookingRequiredCount: bookingRequiredCount,
    bookingDoneCount: bookingDoneCount,
    placeCount: placeCount,
    verifiedCount: verifiedCount,
    conceptAvg: conceptAvg,
    hasCoords: plan.dataMode === 'sample',
    pace: pace,
    summary: summary,
    legs: legs
  };

  plan.score = scorePlan(plan, trip, plan.computed);
  return plan.computed;
}

// ---------- 여행 생성 ----------
export function createTripFromInput(rawInput) {
  const input = Object.assign({}, defaultInput(), rawInput || {});
  input.destination = String(input.destination || '').trim();
  input.adults = Math.max(1, Number(input.adults) || 1);
  input.children = Math.max(0, Number(input.children) || 0);
  input.budget = Math.max(0, Number(input.budget) || 0);

  const regionKey = dp.resolveRegionKey(input.destination);
  const sampleOk = !!(regionKey && dp.isSampleRegion(regionKey));
  const dates = enumerateDates(input.startDate, input.endDate);
  if (!dates.length) dates.push(input.startDate);
  const days = dates.length;
  const nights = Math.max(0, days - 1);
  const region = sampleOk ? REGIONS[regionKey] : null;

  const trip = {
    id: 'trip-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 46656).toString(36),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    dataVersion: 1,
    input: input,
    regionKey: sampleOk ? regionKey : null,
    isSampleRegion: sampleOk,
    destinationName: region ? region.name : input.destination,
    dates: dates,
    days: days,
    nights: nights,
    plans: [],
    selectedPlanId: null,
    checklist: defaultChecklist(),
    savedAt: null
  };

  for (let i = 0; i < CONCEPT_ORDER.length; i++) {
    const ck = CONCEPT_ORDER[i];
    const plan = sampleOk ? buildSamplePlan(trip, regionKey, ck) : buildTemplatePlan(trip, ck);
    trip.plans.push(plan);
  }
  trip.selectedPlanId = trip.plans[0].id;
  return trip;
}

export function getPlan(trip, planId) {
  if (!trip || !trip.plans) return null;
  for (let i = 0; i < trip.plans.length; i++) {
    if (trip.plans[i].id === planId) return trip.plans[i];
  }
  return null;
}

// ---------- 비 오는 날 실내 보기 토글 ----------
export function applyRainyMode(plan, trip, on) {
  let changed = 0;
  for (let di = 0; di < plan.days.length; di++) {
    const items = plan.days[di].items;
    for (let ii = 0; ii < items.length; ii++) {
      const item = items[ii];
      if (on) {
        if (item.originalPlaceId) continue;
        const cur = dp.getPlace(plan, item.placeId);
        if (!cur || cur.indoor || cur.category === '숙소') continue;
        const alt = getWeatherAlt(plan, cur, item.slot);
        if (!alt) continue;
        item.originalPlaceId = item.placeId;
        item.placeId = alt.id;
        item.rainyReplaced = true;
        changed++;
      } else {
        if (!item.originalPlaceId) continue;
        item.placeId = item.originalPlaceId;
        item.originalPlaceId = null;
        item.rainyReplaced = false;
        changed++;
      }
    }
  }
  plan.isRainyPreview = !!on;
  plan.rainyCount = countRainy(plan);
  recalculatePlan(plan, trip);
  return changed;
}

export function countRainy(plan) {
  let n = 0;
  for (let di = 0; di < plan.days.length; di++) {
    const items = plan.days[di].items;
    for (let ii = 0; ii < items.length; ii++) {
      if (items[ii].originalPlaceId) n++;
    }
  }
  return n;
}

// ---------- 장소 교체 ----------
export function swapItem(plan, trip, dayNumber, itemId, newPlaceId) {
  const newPlace = dp.getPlace(plan, newPlaceId);
  if (!newPlace) return { ok: false, reason: '장소를 찾을 수 없습니다.' };
  for (let di = 0; di < plan.days.length; di++) {
    const day = plan.days[di];
    if (day.day !== dayNumber) continue;
    for (let ii = 0; ii < day.items.length; ii++) {
      const item = day.items[ii];
      if (item.id !== itemId) continue;
      const oldPlace = dp.getPlace(plan, item.placeId);
      item.placeId = newPlaceId;
      item.originalPlaceId = null;
      item.rainyReplaced = false;
      // 예약 상태는 새 장소가 예약 필요일 때만 유지할 수 있으므로 초기화
      item.booked = false;
      item.bookingNumber = '';
      plan.rainyCount = countRainy(plan);
      recalculatePlan(plan, trip);
      return { ok: true, oldPlace: oldPlace, newPlace: newPlace };
    }
  }
  return { ok: false, reason: '일정 항목을 찾을 수 없습니다.' };
}

// ---------- 일정 요약 텍스트 (공유용) ----------
export function buildShareText(trip, plan) {
  const c = plan.computed;
  const input = trip.input;
  const lines = [];
  lines.push('[딸깍여행] ' + plan.name);
  lines.push('기간: ' + formatDateKR(trip.dates[0]) + ' ~ ' + formatDateKR(trip.dates[trip.dates.length - 1]) + ' · ' + tripLengthLabel(trip));
  const peopleText = '성인 ' + input.adults + '명' + (input.children > 0 ? ' · 어린이 ' + input.children + '명' : '');
  lines.push('인원: ' + peopleText + (input.budget > 0 ? ' · 예산 ₩' + Number(input.budget).toLocaleString('ko-KR') : ''));
  lines.push('예상 비용: ₩' + c.totalCost.toLocaleString('ko-KR') + ' (1인 ₩' + c.perPersonCost.toLocaleString('ko-KR') + ')');
  lines.push('완성도 점수: ' + plan.score.total + '/100 (' + plan.score.grade + ')');
  if (plan.dataMode === 'sample') {
    if (plan.liveSource === DATA_SOURCE.TOURAPI) {
      lines.push('※ TourAPI 실데이터 기반 일정입니다. 요금·운영정보는 방문 전 한 번 더 확인하세요.');
    } else {
      lines.push('※ 샘플 데이터 기반 일정입니다. 실제 영업 정보는 방문 전 확인하세요.');
    }
  } else {
    lines.push('※ TourAPI 연동 전 템플릿 일정입니다. 실제 장소 정보는 "정보 확인 필요" 상태입니다.');
  }
  lines.push('');
  for (let di = 0; di < plan.days.length; di++) {
    const day = plan.days[di];
    lines.push('■ ' + day.day + '일차' + (day.date ? ' (' + formatDateKR(day.date) + ')' : ''));
    for (let ii = 0; ii < day.items.length; ii++) {
      const item = day.items[ii];
      const place = dp.getPlace(plan, item.placeId);
      if (!place) continue;
      const name = String(place.name).replace(/\s*\(샘플\)\s*/g, '');
      if (ii > 0 && item.travelKm > 0) {
        lines.push('   ↓ 약 ' + item.travelKm + 'km · ' + item.travelMin + '분');
      }
      let line = item.startTime + ' ' + name + ' [' + place.category + ']';
      if (place.category !== '숙소') line += ' (' + item.durationMin + '분)';
      line += ' · 예상 ₩' + Number(item.cost || 0).toLocaleString('ko-KR');
      if (item.booked) line += ' · 예약완료' + (item.bookingNumber ? ' No.' + item.bookingNumber : '');
      lines.push(line);
    }
    lines.push('');
  }
  if (input.special) lines.push('요청 메모: ' + input.special);
  return lines.join('\n');
}
