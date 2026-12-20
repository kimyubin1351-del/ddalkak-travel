// ============================================================
// 딸깍여행 V2.0 — UI 컴포넌트 (HTML 문자열 렌더러)
// ------------------------------------------------------------
// 외부 라이브러리 없이 ES 모듈 + 템플릿 문자열로 화면을 그립니다.
// 모든 사용자 입력·장소 이름은 esc()로 이스케이프합니다.
// ============================================================

import { CONCEPTS, CONCEPT_ORDER, REGIONS, REGION_ORDER, SLOT_LABELS, CATEGORY_ICONS, DATA_SOURCE } from '../data/sampleData.js';
import * as dp from '../services/dataProvider.js';
import * as links from '../services/links.js';
import { formatDateKR, tripLengthLabel, getPlanPaceLabel, totalPeople } from '../services/planner.js';
import { isKakaoMapReady } from '../services/mapAdapter.js';
import { CONFIG } from '../../config.js';

// ---------- 유틸 ----------
export function esc(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtKRW(n) {
  return '₩' + Math.round(Number(n) || 0).toLocaleString('ko-KR');
}

export function fmtNum(n) {
  return Math.round(Number(n) || 0).toLocaleString('ko-KR');
}

export function badge(label, kind) {
  return '<span class="badge badge-' + (kind || 'muted') + '">' + esc(label) + '</span>';
}

export function sourceBadge(place) {
  const b = dp.getBadge(place);
  return badge(b.label, b.kind);
}

function catIcon(cat) {
  return CATEGORY_ICONS[cat] || '📍';
}

function cleanName(name) {
  return String(name || '').replace(/\s*\(샘플\)\s*/g, '');
}

function shortName(name) {
  return cleanName(name);
}

const PEOPLE_ICON = '👥';

const CONCEPT_SHORT = { healing: '힐링', gourmet: '미식', activity: '액티비티' };

export function fmtDur(min) {
  const m = Math.round(Number(min) || 0);
  if (m <= 0) return '0분';
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return r + '분';
  return h + '시간' + (r > 0 ? ' ' + r + '분' : '');
}

// ---------- 브랜드 / 하단 네비 ----------
export function brandMark(size) {
  const s = size || 34;
  return '<svg class="brand-svg" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
    '<circle cx="24" cy="24" r="21" stroke="#C5A059" stroke-width="1.6"/>' +
    '<path d="M24 8 L28 20 L40 24 L28 28 L24 40 L20 28 L8 24 L20 20 Z" fill="#C5A059" fill-opacity="0.92"/>' +
    '<circle cx="24" cy="24" r="3.2" fill="#121A2B"/>' +
    '</svg>';
}

export function bottomNav(active) {
  const items = [
    { key: 'home', label: '홈', icon: '<path d="M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5.4v-6H9.4v6H4a1 1 0 0 1-1-1z"/>' },
    { key: 'create', label: '만들기', icon: '<path d="M12 3v18M3 12h18" stroke-width="2.2" stroke-linecap="round" fill="none"/>' },
    { key: 'trips', label: '나의 여행', icon: '<path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm8 1v4h4" fill="none" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 12h7M8.5 15.5h5" stroke-width="1.6" stroke-linecap="round" fill="none"/>' },
    { key: 'guide', label: '가이드', icon: '<circle cx="12" cy="12" r="9" fill="none" stroke-width="1.8"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" stroke="none"/>' }
  ];
  const navActive = active === 'budget' || active === 'bookings' || active === 'plans' || active === 'detail' ? 'trips' : active;
  return '<nav class="bottom-nav" aria-label="주요 메뉴">' + items.map(function (it) {
    const on = (it.key === active) || (it.key === 'create' && (active === 'create' || active === 'plans')) || (it.key === 'trips' && (active === 'trips' || active === 'detail' || active === 'budget' || active === 'bookings')) || (it.key === 'home' && active === 'home');
    return '<button class="nav-item' + (on ? ' active' : '') + '" data-nav="' + it.key + '" aria-label="' + it.label + '">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" stroke="currentColor" aria-hidden="true">' + it.icon + '</svg>' +
      '<span>' + it.label + '</span></button>';
  }).join('') + '</nav>';
}

export function topBar(opts) {
  const o = opts || {};
  let left = '';
  if (o.back) {
    left = '<button class="icon-btn" data-nav="' + o.back + '" aria-label="뒤로">‹</button>';
  }
  const right = o.right || '';
  return '<header class="topbar">' +
    '<div class="topbar-left">' + left + '<div class="topbar-titles"><h1 class="topbar-title">' + esc(o.title || '') + '</h1></div></div>' +
    '<div class="topbar-right">' + right + '</div></header>';
}

// ---------- 메인(홈) ----------
function regionCard(r) {
  return '<button class="region-card" data-action="pick-region" data-region="' + r.key + '" aria-label="' + esc(r.name) + '으로 여행 만들기">' +
    '<img src="' + r.image + '" alt="' + esc(r.name) + ' 무드 이미지" loading="lazy">' +
    '<span class="region-shade"></span>' +
    '<span class="region-text"><span class="region-name">' + esc(r.name) + '</span><span class="region-tag">' + esc(r.tagline) + '</span></span>' +
    '<span class="region-go" aria-hidden="true">→</span>' +
    '</button>';
}

function recentTripCard(trip) {
  const dates = trip.dates && trip.dates.length ? formatDateKR(trip.dates[0]) + ' ~ ' + formatDateKR(trip.dates[trip.dates.length - 1]) : '';
  let cost = 0;
  if (trip.plans && trip.plans.length) {
    const sel = trip.plans.filter(function (p) { return p.id === trip.selectedPlanId; })[0] || trip.plans[0];
    cost = sel && sel.computed ? sel.computed.totalCost : 0;
  }
  const concepts = (trip.plans || []).map(function (p) { return CONCEPTS[p.concept] ? CONCEPTS[p.concept].label : ''; }).filter(Boolean).join(' · ');
  return '<button class="recent-card" data-action="open-trip" data-trip-id="' + esc(trip.id) + '">' +
    '<span class="recent-thumb"><img src="' + ((trip.plans && trip.plans[0] && trip.plans[0].image) || 'assets/hero.png') + '" alt=""></span>' +
    '<span class="recent-body"><span class="recent-top"><strong>' + esc(trip.destinationName) + ' · ' + tripLengthLabel(trip) + '</strong>' + sourceBadge(trip.isSampleRegion ? { dataSource: DATA_SOURCE.SAMPLE } : { dataSource: DATA_SOURCE.PLACEHOLDER }) + '</span>' +
    '<span class="recent-meta">' + esc(dates) + ' · ' + (trip.input ? totalPeople(trip.input) : 1) + '명</span>' +
    '<span class="recent-meta">' + esc(concepts) + ' · 예상 ' + fmtKRW(cost) + '</span></span>' +
    '<span class="recent-go">›</span></button>';
}

export function renderHome(state) {
  const trips = state.trips || [];
  const recent = trips.slice(0, 2);
  const kakaoOn = isKakaoMapReady();
  const statusDetail = kakaoOn
    ? '카카오맵 연결됨 · TourAPI · 기상청 · LLM · Supabase 미연동 — 연결 상태 보기'
    : 'TourAPI · 카카오맵 · 기상청 · LLM · Supabase 미연동 — 연결 상태 보기';
  return '<section class="view view-home">' +
    '<header class="hero">' +
    '<img class="hero-img" src="assets/hero.png" alt="제주 오션뷰 부티크 호텔 테라스">' +
    '<div class="hero-overlay"></div>' +
    '<div class="hero-inner">' +
    '<div class="hero-top"><div class="brand">' + brandMark(28) + '<span class="brand-name">딸깍여행</span></div></div>' +
    '<div class="hero-content">' +
    '<h1 class="hero-title">여행 준비는 딸깍,<br><em>설렘은 가득!</em></h1>' +
    '<p class="hero-desc">목적지와 날짜만 고르면 3가지 일정과 예상 경비를 한 번에</p>' +
    '<button class="btn btn-gold btn-lg btn-block" data-action="start-create">딸깍! 여행 만들기 <span class="btn-arrow">→</span></button>' +
    '</div>' +
    '</div>' +
    '</header>' +
    '<main class="home-body">' +
    '<section class="section section-regions">' +
    '<div class="section-head"><h2 class="section-title">인기 국내 지역</h2><span class="section-more">눌러서 바로 시작</span></div>' +
    '<div class="region-grid">' + REGION_ORDER.map(function (k) { return regionCard(REGIONS[k]); }).join('') + '</div>' +
    '</section>' +
    '<section class="section">' +
    '<div class="section-head"><h2 class="section-title">최근 저장한 나의 여행</h2><button class="link-btn" data-nav="trips">전체 보기</button></div>' +
    (recent.length
      ? '<div class="recent-list">' + recent.map(recentTripCard).join('') + '</div>'
      : '<div class="empty-card"><div class="empty-icon">🧳</div><p><strong>아직 저장한 여행이 없습니다.</strong></p><p class="muted">첫 여행을 딸깍 만들어 보고 저장해 보세요. 저장한 여행은 이 기기에 그대로 유지됩니다.</p><button class="btn btn-outline btn-sm" data-action="start-create">딸깍! 여행 만들기</button></div>') +
    '</section>' +
    '<section class="section">' +
    '<button class="status-strip" data-nav="guide"><span class="status-dot"></span><span class="status-text"><strong>샘플 데이터로 동작 중</strong><span>' + statusDetail + '</span></span><span class="chev">›</span></button>' +
    '</section>' +
    '<p class="footnote">딸깍여행 ' + esc(CONFIG.APP_VERSION) + ' · 가격·영업정보는 샘플 데이터이며 실제와 다를 수 있습니다.</p>' +
    '</main>' +
    '</section>';
}

// ---------- 입력 화면 ----------
function chip(label, active, attrs) {
  return '<button type="button" class="chip' + (active ? ' active' : '') + '" ' + attrs + '>' + esc(label) + '</button>';
}

export function renderCreate(state) {
  const inp = state.input;
  const open = !!state.createAccordionOpen;
  const regionKey = dp.resolveRegionKey(inp.destination);
  const days = state.daysPreview || 0;
  const nights = state.nightsPreview || 0;
  const lengthText = inp.startDate && inp.endDate
    ? (nights > 0 ? nights + '박 ' + days + '일' : '당일 (' + days + '일)') : '날짜를 선택하세요';

  const companions = [['혼자', '혼자'], ['커플', '커플'], ['친구', '친구'], ['가족·아이', '가족·아이'], ['부모님', '부모님']];
  const transports = [['car', '자가용'], ['rental', '렌터카'], ['transit', '대중교통'], ['walk', '도보+택시']];
  const styles = ['휴식', '미식', '액티비티', '사진', '쇼핑', '문화'];
  const lodgings = [['any', '상관없음'], ['프리미엄', '프리미엄 호텔'], ['부티크', '부티크 스테이'], ['가성비', '가성비 숙소']];
  const foods = ['아무거나', '한식', '해산물', '채식', '양식'];
  const paces = [['auto', '콘셉트 맞춤'], ['relaxed', '여유'], ['balanced', '보통'], ['packed', '알찬']];
  const budgets = [500000, 1000000, 1500000, 2000000, 3000000];

  return '<section class="view view-create">' +
    topBar({ title: '여행 정보 입력', back: 'home' }) +
    '<main class="page-body">' +
    '<p class="lead">목적지·날짜·인원·예산만 채우면 바로 만들 수 있고, 취향은 아래 <strong>선택 정보</strong>에서 다듬어 드립니다.</p>' +

    '<div class="form-card">' +
    '<label class="field-label" for="input-destination">여행 목적지</label>' +
    '<div class="chip-wrap">' +
    REGION_ORDER.map(function (k) {
      const r = REGIONS[k];
      return chip(r.name, regionKey === k, 'data-action="set-destination" data-region="' + k + '" data-name="' + esc(r.name) + '"');
    }).join('') +
    '</div>' +
    '<input class="input" id="input-destination" type="text" value="' + esc(inp.destination) + '" placeholder="직접 입력 (예: 대구, 통영, 전주)" autocomplete="off">' +
    '<p class="field-hint" id="destination-hint">' + (regionKey ? '✓ ' + esc(REGIONS[regionKey].name) + ' — 샘플 장소 데이터로 실제 동선·비용을 계산합니다.' : (inp.destination.trim() ? 'ⓘ 샘플 지역 외 — "구조 미리보기" 템플릿으로 생성됩니다 (정보 확인 필요 표시).' : '위 5개 지역은 엄선된 샘플 데이터로 생성됩니다. 다른 지역도 입력할 수 있습니다.')) + '</p>' +

    '<label class="field-label" for="input-origin">출발 지역</label>' +
    '<input class="input" id="input-origin" type="text" value="' + esc(inp.origin) + '" placeholder="예: 목포, 서울" autocomplete="off">' +

    '<div class="field-row">' +
    '<div class="field-col"><label class="field-label" for="input-start">출발일</label><input class="input" id="input-start" type="date" value="' + esc(inp.startDate) + '"></div>' +
    '<div class="field-col"><label class="field-label" for="input-end">귀가일</label><input class="input" id="input-end" type="date" value="' + esc(inp.endDate) + '"></div>' +
    '</div>' +
    '<div class="nights-pill" id="nights-pill">' + esc(lengthText) + '</div>' +

    '<div class="field-row">' +
    '<div class="field-col"><span class="field-label">성인</span><div class="stepper"><button type="button" class="stepper-btn" data-action="people" data-target="adults" data-delta="-1" aria-label="성인 줄이기">−</button><span class="stepper-val" id="adults-val">' + inp.adults + '</span><button type="button" class="stepper-btn" data-action="people" data-target="adults" data-delta="1" aria-label="성인 늘리기">+</button></div></div>' +
    '<div class="field-col"><span class="field-label">어린이</span><div class="stepper"><button type="button" class="stepper-btn" data-action="people" data-target="children" data-delta="-1" aria-label="어린이 줄이기">−</button><span class="stepper-val" id="children-val">' + inp.children + '</span><button type="button" class="stepper-btn" data-action="people" data-target="children" data-delta="1" aria-label="어린이 늘리기">+</button></div></div>' +
    '</div>' +

    '<label class="field-label" for="input-budget">총 여행 예산 (원)</label>' +
    '<input class="input" id="input-budget" type="number" inputmode="numeric" step="10000" min="0" value="' + esc(inp.budget) + '">' +
    '<div class="chip-wrap chip-wrap-sm">' + budgets.map(function (b) {
      return chip((b / 10000) + '만원', Number(inp.budget) === b, 'data-action="set-budget" data-amount="' + b + '"');
    }).join('') + '</div>' +
    '<p class="field-hint" id="budget-hint" data-budget="' + esc(inp.budget) + '">' + esc(fmtKRW(inp.budget)) + ' 기준으로 예산 적합도를 평가합니다.</p>' +
    '</div>' +

    '<div class="accordion' + (open ? ' open' : '') + '">' +
    '<button type="button" class="accordion-head" data-action="toggle-accordion" aria-expanded="' + (open ? 'true' : 'false') + '"><span><strong>선택 정보 더 입력하기</strong><small>동행 유형 · 이동 수단 · 스타일 · 숙박 · 음식 · 강도 · 특별 조건</small></span><span class="accordion-chev">' + (open ? '▲' : '▼') + '</span></button>' +
    '<div class="accordion-body"' + (open ? '' : ' hidden') + '>' +

    '<div class="opt-group"><span class="field-label">동행 유형</span><div class="chip-wrap">' +
    companions.map(function (c) { return chip(c[1], inp.companion === c[0], 'data-action="set-choice" data-field="companion" data-value="' + esc(c[0]) + '"'); }).join('') + '</div></div>' +

    '<div class="opt-group"><span class="field-label">이동 수단</span><div class="chip-wrap">' +
    transports.map(function (t) { return chip(t[1], inp.transport === t[0], 'data-action="set-choice" data-field="transport" data-value="' + esc(t[0]) + '"'); }).join('') + '</div></div>' +

    '<div class="opt-group"><span class="field-label">여행 스타일 <small>복수 선택</small></span><div class="chip-wrap">' +
    styles.map(function (s) { return chip(s, (inp.styles || []).indexOf(s) >= 0, 'data-action="toggle-multi" data-field="styles" data-value="' + esc(s) + '"'); }).join('') + '</div></div>' +

    '<div class="opt-group"><span class="field-label">숙박 스타일</span><div class="chip-wrap">' +
    lodgings.map(function (l) { return chip(l[1], inp.lodgingStyle === l[0], 'data-action="set-choice" data-field="lodgingStyle" data-value="' + esc(l[0]) + '"'); }).join('') + '</div></div>' +

    '<div class="opt-group"><span class="field-label">음식 취향 <small>복수 선택</small></span><div class="chip-wrap">' +
    foods.map(function (f) { return chip(f, (inp.foodPref || []).indexOf(f) >= 0, 'data-action="toggle-multi" data-field="foodPref" data-value="' + esc(f) + '"'); }).join('') + '</div></div>' +

    '<div class="opt-group"><span class="field-label">여행 강도</span><div class="chip-wrap">' +
    paces.map(function (p) { return chip(p[1], inp.pace === p[0], 'data-action="set-choice" data-field="pace" data-value="' + esc(p[0]) + '"'); }).join('') + '</div>' +
    '<p class="field-hint">"콘셉트 맞춤"은 힐링=여유 / 미식=보통 / 액티비티=알찬 코스로 자동 설정됩니다.</p></div>' +

    '<div class="opt-group"><label class="field-label" for="input-special">특별 조건 <small>선택</small></label>' +
    '<textarea class="input textarea" id="input-special" rows="2" placeholder="예: 부모님과 함께라 계단 적은 곳, 아이가 좋아할 체험 위주">' + esc(inp.special) + '</textarea>' +
    '<p class="field-hint">입력한 메모는 일정 요약·공유 텍스트에 함께 저장됩니다. (LLM 일정 조정 반영은 Phase 2)</p></div>' +

    '</div></div>' +

    '<button class="btn btn-gold btn-lg btn-block btn-generate" data-action="generate">딸깍! 여행 만들기 <span class="btn-arrow">→</span></button>' +
    '<p class="footnote center">생성된 일정은 <strong>샘플 데이터</strong> 기준이며 실제 영업 정보와 다를 수 있습니다.</p>' +
    '</main>' +
    '</section>';
}

// ---------- 점수 항목 ----------
function scoreRowsHtml(plan) {
  return plan.score.items.map(function (it) {
    const pct = it.max > 0 ? Math.round((it.score / it.max) * 100) : 0;
    const statusClass = it.status === 'unverified' ? 'st-unverified' : (it.status === 'estimated' ? 'st-estimated' : (it.status === 'verified' ? 'st-verified' : 'st-calculated'));
    return '<div class="score-row ' + statusClass + '">' +
      '<div class="score-row-head"><span class="score-label">' + esc(it.label) + '</span>' +
      '<span class="score-status">' + esc(it.statusLabel) + '</span>' +
      '<span class="score-num">' + it.score + '<small>/' + it.max + '</small></span></div>' +
      '<div class="score-bar"><span class="score-fill" style="width:' + pct + '%"></span></div>' +
      '<p class="score-detail">' + esc(it.detail) + '</p>' +
      '</div>';
  }).join('');
}

// ---------- 플랜 카드 ----------
function isStyleRecommended(plan, input) {
  const styles = (input && input.styles) || [];
  if (plan.concept === 'healing' && styles.indexOf('휴식') >= 0) return true;
  if (plan.concept === 'gourmet' && styles.indexOf('미식') >= 0) return true;
  if (plan.concept === 'activity' && styles.indexOf('액티비티') >= 0) return true;
  return false;
}

// ---------- 한눈에 비교표 ----------
function bestFlags(values, dir) {
  const valid = values.filter(function (v) { return isFinite(v); });
  if (!valid.length) return values.map(function () { return false; });
  const best = dir === 'max' ? Math.max.apply(null, valid) : Math.min.apply(null, valid);
  const allSame = valid.every(function (v) { return v === best; });
  if (allSame) return values.map(function () { return false; });
  return values.map(function (v) { return v === best; });
}

function renderCompareTable(state, trip) {
  const plans = trip.plans || [];
  if (!plans.length) return '';
  const focusedId = (state && state.focusPlanId) || trip.selectedPlanId || plans[0].id;
  const costs = plans.map(function (p) { return p.computed.totalCost; });
  const perPersons = plans.map(function (p) { return p.computed.perPersonCost; });
  const times = plans.map(function (p) { return p.computed.hasCoords ? p.computed.totalTravelMin : Infinity; });
  const fatigues = plans.map(function (p) { return p.computed.fatigue.score; });
  const scores = plans.map(function (p) { return p.score.total; });
  const flags = {
    cost: bestFlags(costs, 'min'),
    per: bestFlags(perPersons, 'min'),
    time: bestFlags(times, 'min'),
    fatigue: bestFlags(fatigues, 'min'),
    score: bestFlags(scores, 'max')
  };
  let anyBest = false;
  Object.keys(flags).forEach(function (k) { if (flags[k].some(Boolean)) anyBest = true; });

  const rows = [
    { label: '총 예상액', key: 'cost', val: function (p, i) { return fmtKRW(costs[i]); } },
    { label: '1인당', key: 'per', val: function (p, i) { return fmtKRW(perPersons[i]); } },
    { label: '이동시간', key: 'time', val: function (p, i) { return times[i] === Infinity ? '—' : fmtDur(times[i]); } },
    { label: '피로도', key: 'fatigue', val: function (p, i) { return p.computed.fatigue.label + ' ' + fatigues[i] + '/5'; } },
    { label: '완성도', key: 'score', val: function (p, i) { return scores[i] + '점'; } }
  ];

  let headCells = '';
  plans.forEach(function (p) {
    const c = CONCEPTS[p.concept] || {};
    headCells += '<th scope="col">' +
      '<button type="button" class="cmp-plan' + (p.id === focusedId ? ' is-focused' : '') + '" data-action="focus-plan" data-plan-id="' + esc(p.id) + '">' +
      '<span class="cmp-code">' + esc(c.code || '') + '</span>' +
      '<span class="cmp-name">' + esc(CONCEPT_SHORT[p.concept] || c.label || '') + '</span>' +
      '</button></th>';
  });

  const bodyRows = rows.map(function (row) {
    let tds = '';
    plans.forEach(function (p, i) {
      const cls = 'cmp-cell' + (flags[row.key][i] ? ' is-best' : '') + (p.id === focusedId ? ' col-focused' : '');
      const label = (CONCEPT_SHORT[p.concept] || '') + ' ' + row.label + ' ' + row.val(p, i);
      tds += '<td><button type="button" class="' + cls + '" data-action="focus-plan" data-plan-id="' + esc(p.id) + '" aria-label="' + esc(label) + '"><span class="cmp-val">' + esc(row.val(p, i)) + '</span></button></td>';
    });
    return '<tr><th scope="row">' + esc(row.label) + '</th>' + tds + '</tr>';
  }).join('');

  return '<section class="compare-card" aria-label="한눈에 비교표">' +
    '<div class="compare-head"><h2>한눈에 비교</h2><span>플랜을 누르면 바로 이동</span></div>' +
    '<table class="compare-table">' +
    '<thead><tr><th class="cmp-corner" scope="col"><span class="sr-only">항목</span></th>' + headCells + '</tr></thead>' +
    '<tbody>' + bodyRows + '</tbody>' +
    '</table>' +
    (anyBest ? '<p class="compare-legend"><i class="cmp-dot"></i>금색 표시가 3개 중 가장 유리한 값</p>' : '') +
    '</section>';
}

export function renderPlanCard(plan, trip, state) {
  const c = plan.computed;
  const concept = CONCEPTS[plan.concept];
  const liveTour = plan.liveSource === DATA_SOURCE.TOURAPI;
  const srcKind = liveTour ? 'live' : (plan.dataMode === 'sample' ? 'sample' : 'warn');
  const srcLabel = liveTour ? 'TourAPI 실데이터' : (plan.dataMode === 'sample' ? '샘플 데이터' : '정보 확인 필요 · 템플릿');
  const rec = isStyleRecommended(plan, trip.input);
  const focusedId = (state && state.focusPlanId) || trip.selectedPlanId || '';
  const focused = focusedId === plan.id;
  const courseItems = (c.summary.attractions || []).concat(c.summary.foods || []);
  const courseText = courseItems.slice(0, 4).map(shortName).join(' · ') + (courseItems.length > 4 ? ' 외' : '');
  const lodgingText = c.summary.lodging ? cleanName(c.summary.lodging) : (trip.nights > 0 ? '숙소 없음' : '당일치기 — 숙소 없음');
  const moveText = c.hasCoords ? c.totalDistanceKm.toFixed(1) + 'km' : '정보 확인 필요';
  const moveSub = c.hasCoords ? fmtDur(c.totalTravelMin) : '좌표 없는 템플릿';

  return '<article class="plan-card' + (focused ? ' is-focused' : '') + '" id="plan-' + esc(plan.id) + '" data-plan-id="' + esc(plan.id) + '">' +
    '<div class="plan-cover"><img src="' + plan.image + '" alt="' + esc(concept.label) + ' 콘셉트 이미지">' +
    '<span class="plan-cover-shade"></span>' +
    '<span class="plan-code">' + concept.code + '</span>' +
    '<div class="plan-badges">' + badge(srcLabel, srcKind) + (rec ? badge('취향 추천', 'gold') : '') + '</div>' +
    '<div class="plan-cover-text"><span class="plan-concept-label">' + esc(concept.fullLabel) + '</span><h3 class="plan-name">' + esc(plan.name) + '</h3></div>' +
    '</div>' +
    '<div class="plan-body">' +
    '<div class="stat-grid">' +
    '<div class="stat stat-main"><span class="stat-label">총 예상액</span><span class="stat-value">' + fmtKRW(c.totalCost) + '</span><span class="stat-sub">1인당 ' + fmtKRW(c.perPersonCost) + '</span></div>' +
    '<div class="stat"><span class="stat-label">완성도 점수</span><span class="stat-value">' + plan.score.total + '<small>/100</small></span><span class="stat-sub">' + esc(plan.score.grade) + '</span></div>' +
    '<div class="stat"><span class="stat-label">이동 거리·시간</span><span class="stat-value stat-value-sm">' + esc(moveText) + '</span><span class="stat-sub">' + esc(moveSub) + '</span></div>' +
    '<div class="stat"><span class="stat-label">피로도</span><span class="stat-value">' + esc(c.fatigue.label) + ' <small>' + c.fatigue.score + '/5</small></span><span class="stat-sub">강도 ' + esc(getPlanPaceLabel(plan, trip)) + '</span></div>' +
    '</div>' +
    '<div class="plan-facts">' +
    '<div class="plan-fact"><span>숙소</span><b>' + esc(lodgingText) + '</b></div>' +
    '<div class="plan-fact"><span>코스</span><b>' + esc(courseText || '—') + '</b></div>' +
    '</div>' +
    '<details class="score-details">' +
    '<summary><span>점수 상세 보기</span><b>' + plan.score.total + '/100 · ' + esc(plan.score.grade) + '</b><i>▾</i></summary>' +
    '<div class="score-rows">' + scoreRowsHtml(plan) + '</div>' +
    '<p class="score-note">' + esc(plan.description) + '</p>' +
    '<p class="score-note">추천 대상 · ' + esc(plan.recommendedFor) + '</p>' +
    '</details>' +
    '<button class="btn btn-gold btn-block" data-action="open-plan" data-plan-id="' + esc(plan.id) + '">일정 자세히 보기 <span class="btn-arrow">→</span></button>' +
    '</div>' +
    '</article>';
}

export function renderPlans(state, trip) {
  const inp = trip.input;
  const peopleText = '성인 ' + inp.adults + '명' + (inp.children > 0 ? ' · 어린이 ' + inp.children + '명' : '');
  const dates = trip.dates && trip.dates.length ? formatDateKR(trip.dates[0]) + ' ~ ' + formatDateKR(trip.dates[trip.dates.length - 1]) : '';
  const notice = trip.isSampleRegion
    ? '<div class="notice-line notice-line-sample"><span class="badge badge-sample">샘플 데이터</span><span>장소·가격은 예시이며 실제 정보는 연동 후 확정됩니다.</span></div>'
    : '<div class="notice-line notice-line-warn"><span class="badge badge-warn">정보 확인 필요</span><span>TourAPI 연동 전 템플릿 — 실제 장소 정보가 아닙니다.</span></div>';
  const special = inp.special ? '<div class="special-note"><span>요청 메모</span><p>' + esc(inp.special) + '</p><small>요약·공유 텍스트에 함께 저장됩니다 (LLM 일정 조정 반영은 Phase 2).</small></div>' : '';

  return '<section class="view view-plans">' +
    topBar({ title: '3가지 콘셉트 여행', back: 'create', right: '<button class="btn btn-ghost btn-sm" data-nav="create">조건 수정</button>' }) +
    '<main class="page-body">' +
    '<div class="trip-brief">' +
    '<div class="trip-brief-main"><span class="trip-brief-dest">' + esc(trip.destinationName) + '</span><span class="trip-brief-len">' + tripLengthLabel(trip) + '</span></div>' +
    '<div class="trip-brief-meta"><span>' + esc(dates) + '</span><span>' + esc(inp.origin) + ' 출발</span><span>' + esc(peopleText) + '</span><span>예산 ' + fmtKRW(inp.budget) + '</span></div>' +
    '</div>' +
    notice +
    special +
    renderCompareTable(state, trip) +
    '<div class="plan-list">' + trip.plans.map(function (p) { return renderPlanCard(p, trip, state); }).join('') + '</div>' +
    '<p class="footnote center">100점 기준 7개 항목 평가 · 샘플·템플릿 장소는 "검증 미완료"로 감점됩니다.</p>' +
    '</main>' +
    '</section>';
}

// ---------- SVG 동선 지도 ----------
function projectPoints(points, W, H, pad) {
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }
  if (maxLat - minLat < 0.01) { maxLat += 0.005; minLat -= 0.005; }
  if (maxLng - minLng < 0.01) { maxLng += 0.005; minLng -= 0.005; }
  const midLat = (minLat + maxLat) / 2;
  const cos = Math.cos((midLat * Math.PI) / 180);
  const spanX = (maxLng - minLng) * cos;
  const spanY = (maxLat - minLat);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);
  const offX = (W - spanX * scale) / 2;
  const offY = (H - spanY * scale) / 2;
  return points.map(function (p) {
    return {
      x: offX + (p.lng - minLng) * cos * scale,
      y: offY + (maxLat - p.lat) * scale,
      label: p.label,
      isStay: p.isStay
    };
  });
}

export function renderRouteMap(plan, dayNumber) {
  const day = plan.days.filter(function (d) { return d.day === dayNumber; })[0];
  if (!day) return { svg: '', legend: '', hasCoords: false };
  const pts = [];
  for (let i = 0; i < day.items.length; i++) {
    const it = day.items[i];
    const place = dp.getPlace(plan, it.placeId);
    if (!place || typeof place.lat !== 'number' || typeof place.lng !== 'number') continue;
    pts.push({ lat: place.lat, lng: place.lng, label: cleanName(place.name), isStay: place.category === '숙소' });
  }
  if (!pts.length) return { svg: '', legend: '', hasCoords: false };

  const W = 340, H = 210, pad = 26;
  const proj = projectPoints(pts, W, H, pad);
  // 같은 좌표에 겹치는 핀(예: 비자림과 그 옆 식당)은 보기 좋게 살짝 흩어 놓습니다.
  const placed = [];
  for (let i = 0; i < proj.length; i++) {
    const base = proj[i];
    let px = base.x;
    let py = base.y;
    for (let attempt = 0; attempt < 14; attempt++) {
      let clash = false;
      for (let j = 0; j < placed.length; j++) {
        const dx = px - placed[j].x;
        const dy = py - placed[j].y;
        if (dx * dx + dy * dy < 22 * 22) { clash = true; break; }
      }
      if (!clash) break;
      const ang = (attempt + 1) * (Math.PI / 3) + i * 0.9;
      const rad = 15 + Math.floor(attempt / 6) * 7;
      px = Math.max(18, Math.min(W - 18, base.x + Math.cos(ang) * rad));
      py = Math.max(18, Math.min(H - 18, base.y + Math.sin(ang) * rad));
    }
    placed.push({ x: px, y: py });
  }
  for (let i = 0; i < proj.length; i++) { proj[i].x = placed[i].x; proj[i].y = placed[i].y; }
  const linePts = proj.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');

  let grid = '';
  for (let gx = 1; gx < 5; gx++) {
    grid += '<line x1="' + (gx * W / 5) + '" y1="0" x2="' + (gx * W / 5) + '" y2="' + H + '" stroke="#E8E1D5" stroke-width="0.6"/>';
  }
  for (let gy = 1; gy < 4; gy++) {
    grid += '<line x1="0" y1="' + (gy * H / 4) + '" x2="' + W + '" y2="' + (gy * H / 4) + '" stroke="#E8E1D5" stroke-width="0.6"/>';
  }

  let pins = '';
  let legend = '';
  let n = 0;
  for (let i = 0; i < proj.length; i++) {
    const p = proj[i];
    if (p.isStay) {
      pins += '<g><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="10" fill="#121A2B" stroke="#C5A059" stroke-width="1.6"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 3.5).toFixed(1) + '" text-anchor="middle" font-size="9" fill="#C5A059" font-weight="700">숙</text></g>';
    } else {
      n++;
      pins += '<g><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="11" fill="#C5A059" stroke="#FAF8F4" stroke-width="2"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#121A2B" font-weight="800">' + n + '</text></g>';
      legend += '<span class="map-legend-item"><b>' + n + '</b> ' + esc(p.label) + '</span>';
    }
  }

  const svg = '<svg class="route-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + dayNumber + '일차 동선 미리보기">' +
    '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#F4F0E7" rx="14"/>' + grid +
    '<polyline points="' + linePts + '" fill="none" stroke="#C5A059" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round" stroke-linecap="round" opacity="0.9"/>' +
    pins + '</svg>';

  return { svg: svg, legend: legend, hasCoords: true };
}

// ---------- 상세 화면 ----------
function timelineItemHtml(plan, day, item, idx) {
  const place = dp.getPlace(plan, item.placeId);
  if (!place) return '';
  const travelHtml = idx > 0
    ? '<div class="tl-leg"><span class="tl-leg-arrow">↓</span>' + (item.travelKm > 0
      ? '약 ' + item.travelKm + 'km · ' + item.travelMin + '분'
      : (plan.dataMode === 'sample' ? '이동 정보 없음' : '이동 정보 확인 필요 (좌표 없음)')) + '</div>'
    : '';
  const pills = (item.rainyReplaced ? '<span class="tl-pill tl-pill-rain">실내 대체</span>' : '') +
    (item.booked ? '<span class="tl-pill tl-pill-ok">예약 완료</span>' : '');
  const subParts = [SLOT_LABELS[item.slot] || item.slot, place.category, place.category === '숙소' ? '1박' : '체류 ' + item.durationMin + '분'];
  return travelHtml +
    '<button class="tl-row' + (item.rainyReplaced ? ' is-rainy' : '') + '" data-action="open-sheet" data-day="' + day.day + '" data-item="' + esc(item.id) + '">' +
    '<span class="tl-time">' + esc(item.startTime) + '</span>' +
    '<span class="tl-cat" aria-hidden="true">' + catIcon(place.category) + '</span>' +
    '<span class="tl-main">' +
    '<span class="tl-name">' + esc(cleanName(place.name)) + '</span>' +
    '<span class="tl-sub">' + esc(subParts.join(' · ')) + pills + '</span>' +
    '</span>' +
    '<span class="tl-cost">' + fmtKRW(item.cost) + '</span>' +
    '<span class="tl-chev" aria-hidden="true">›</span>' +
    '</button>';
}

export function renderDetail(state, trip, plan) {
  const c = plan.computed;
  const concept = CONCEPTS[plan.concept];
  const activeDay = state.activeDay || 1;
  const day = plan.days.filter(function (d) { return d.day === activeDay; })[0] || plan.days[0];
  const dayIdx = day.day - 1;
  const daySum = c.daily[dayIdx] || { distanceKm: 0, travelMin: 0, cost: 0 };
  const rainyOn = !!plan.isRainyPreview;
  const saved = !!trip.savedAt;
  const mapOpen = !!state.mapOpen;
  const kakaoOn = isKakaoMapReady();
  const mapData = renderRouteMap(plan, day.day);

  let mapHtml;
  if (mapData.hasCoords && kakaoOn) {
    // 실제 카카오맵 타일은 app.js afterRender()가 이 캔버스에 그립니다.
    const mapCaption = plan.liveSource === DATA_SOURCE.TOURAPI
      ? '카카오맵 실지도 · TourAPI 실데이터 (요금은 현장 확인)'
      : '카카오맵 실지도 · 장소·가격은 샘플 데이터';
    mapHtml = '<div class="kakao-map" id="kakao-map-canvas" role="img" aria-label="' + day.day + '일차 카카오맵 동선"></div>' +
      '<div class="map-legend">' + mapData.legend + '</div>' +
      '<p class="map-caption">' + mapCaption + '</p>';
  } else if (mapData.hasCoords) {
    mapHtml = mapData.svg + '<div class="map-legend">' + mapData.legend + '</div>' +
      '<p class="map-caption">카카오맵 API 연결 전: 상대 좌표 동선 미리보기 (실제 지도는 API 키 등록 후 전환)</p>';
  } else {
    mapHtml = '<div class="map-empty"><strong>좌표 정보 없음</strong><p>TourAPI 연동 전 템플릿 일정이라 실제 지도를 그릴 좌표가 없습니다. 연동 후 이 자리에 실제 지도가 표시됩니다.</p></div>' +
      '<p class="map-caption">' + (kakaoOn ? '좌표가 없어 카카오맵을 표시할 수 없습니다.' : '카카오맵 API 연결 전: 상대 좌표 동선 미리보기 (실제 지도는 API 키 등록 후 전환)') + '</p>';
  }

  const dayTabs = plan.days.map(function (d) {
    return '<button class="day-tab' + (d.day === day.day ? ' active' : '') + '" data-action="set-day" data-day="' + d.day + '"><strong>' + d.day + '일차</strong><span>' + (d.date ? formatDateKR(d.date) : '') + '</span></button>';
  }).join('');

  const timeline = day.items.map(function (it, i) { return timelineItemHtml(plan, day, it, i); }).join('');

  const rainyBtn = '<button type="button" class="ctrl-btn' + (rainyOn ? ' is-on' : '') + '" data-action="toggle-rainy-btn" aria-pressed="' + (rainyOn ? 'true' : 'false') + '" title="비 오는 날 실내 대체 — 기상청 연동 전 수동 미리보기">' +
    '<span>🌧️ 실내 대체</span><b>' + (rainyOn ? plan.rainyCount + '곳 적용' : c.outdoorWithAltCount + '곳 가능') + '</b></button>';
  const mapBtn = '<button type="button" class="ctrl-btn' + (mapOpen ? ' is-on' : '') + '" data-action="toggle-map" aria-expanded="' + (mapOpen ? 'true' : 'false') + '">' +
    '<span>🗺️ 동선 지도</span><b>' + (mapOpen ? '접기 ▴' : '보기 ▾') + '</b></button>';

  const summaryStrip = '<div class="summary-strip">' +
    '<div class="summary-item"><span>총 예상액</span><strong>' + fmtKRW(c.totalCost) + '</strong><small>1인당 ' + fmtKRW(c.perPersonCost) + '</small></div>' +
    '<div class="summary-item"><span>이동 거리·시간</span><strong>' + (c.hasCoords ? c.totalDistanceKm.toFixed(1) + 'km' : '—') + '</strong><small>' + (c.hasCoords ? '약 ' + fmtDur(c.totalTravelMin) : '정보 확인 필요') + '</small></div>' +
    '<div class="summary-item"><span>장소 수</span><strong>' + c.totalItems + '곳</strong><small>' + plan.days.length + '일 일정</small></div>' +
    '</div>';

  return '<section class="view view-detail">' +
    topBar({
      title: concept.fullLabel, back: 'plans',
      right: '<button class="btn btn-sm ' + (saved ? 'btn-saved' : 'btn-outline') + '" data-action="save-trip">' + (saved ? '✓ 저장됨' : '저장하기') + '</button>'
    }) +
    '<main class="page-body">' +

    '<div class="detail-id">' +
    '<span class="detail-thumb" style="background-image:url(' + plan.image + ')" role="img" aria-label="' + esc(concept.label) + ' 콘셉트 이미지"></span>' +
    '<div class="detail-idtext">' +
    '<h2 class="detail-plan-name">' + esc(plan.name) + '</h2>' +
    '<p class="detail-tagline">' + esc(plan.tagline) + '</p>' +
    '<div class="detail-tags">' + (plan.liveSource === DATA_SOURCE.TOURAPI ? badge('TourAPI 실데이터', 'live') : badge(plan.dataMode === 'sample' ? '샘플 데이터' : '정보 확인 필요 · 템플릿', plan.dataMode === 'sample' ? 'sample' : 'warn')) +
    '<span class="score-pill">완성도 ' + plan.score.total + '/100</span>' + (rainyOn ? badge('비 오는 날 모드', 'rain') : '') + '</div>' +
    '</div></div>' +

    summaryStrip +

    // 슬림 1줄 컨트롤 바 (날씨 실내 대체 · 동선 지도 접기)
    '<div class="control-bar">' + rainyBtn + mapBtn + '</div>' +

    (rainyOn
      ? '<div class="rainy-note"><span>☔ 실내 대체 ' + plan.rainyCount + '곳 적용 중 · 비용·동선 재계산됨</span><button type="button" class="link-btn" data-action="toggle-rainy-off">원래 일정으로</button></div>'
      : '') +

    (mapOpen
      ? '<div class="panel map-panel">' +
        '<div class="panel-head"><h3>' + ((kakaoOn && mapData.hasCoords) ? '동선 지도' : '동선 미리보기') + ' · ' + day.day + '일차</h3><span class="badge ' + (mapData.hasCoords ? 'badge-gold' : 'badge-warn') + '">' + (mapData.hasCoords ? (kakaoOn ? '카카오맵 실지도' : '상대 좌표 SVG') : '좌표 없음') + '</span></div>' +
        '<div id="route-map" data-day="' + day.day + '">' + mapHtml + '</div>' +
        '</div>'
      : '') +

    '<div class="day-tabs" role="tablist">' + dayTabs + '</div>' +
    '<div class="day-strip">' +
    '<span><b>' + day.day + '일차</b>' + (day.date ? ' · ' + formatDateKR(day.date) : '') + '</span>' +
    '<span>' + (mapData.hasCoords ? '이동 ' + daySum.distanceKm.toFixed(1) + 'km · ' + daySum.travelMin + '분' : '이동 정보 확인 필요') + ' · 예상 ' + fmtKRW(daySum.cost) + '</span>' +
    '</div>' +

    '<div class="tl-table">' + timeline + '</div>' +

    '<div class="detail-note">' +
    '<p><strong>일정 수정</strong> — 장소를 누르면 상세 시트가 열리고, <strong>[장소 교체]</strong>로 같은 유형 후보를 고르면 비용·동선이 자동 재계산됩니다. 비 오는 날은 위 <strong>🌧️ 실내 대체</strong> 버튼(기상청 연동 전 수동 미리보기)으로 켜고 끌 수 있습니다.</p>' +
    (plan.dataMode === 'template' ? '<p class="notice-small">템플릿 일정에서는 장소 교체 버튼 대신 "정보 확인 필요" 안내를 표시합니다. TourAPI 연동 후 실제 후보로 교체할 수 있습니다.</p>' : '') +
    '</div>' +

    '<div class="detail-actions">' +
    '<button class="btn btn-outline" data-nav="budget">경비 계산</button>' +
    '<button class="btn btn-outline" data-nav="bookings">예약 관리 <span class="count-pill">' + c.bookingDoneCount + '/' + c.bookingRequiredCount + '</span></button>' +
    '<button class="btn btn-gold" data-action="save-trip">' + (saved ? '✓ 저장됨' : '여행 저장') + '</button>' +
    '</div>' +
    '<p class="footnote center">' + (plan.liveSource === DATA_SOURCE.TOURAPI ? 'TourAPI(한국관광공사) 실데이터 기준입니다 — 요금·운영정보는 방문 전 확인하세요.' : (plan.dataMode === 'sample' ? '모든 장소는 샘플 데이터입니다 — 예약 전 실제 정보를 확인하세요.' : '템플릿 슬롯입니다 — 실제 장소 정보는 TourAPI 연동 후 표시됩니다.')) + '</p>' +
    '</main>' +
    '</section>';
}

// ---------- 장소 상세 / 교체 바텀시트 ----------
function findItem(plan, dayNumber, itemId) {
  for (let di = 0; di < plan.days.length; di++) {
    const day = plan.days[di];
    if (day.day !== dayNumber) continue;
    for (let ii = 0; ii < day.items.length; ii++) {
      if (day.items[ii].id === itemId) return { day: day, item: day.items[ii], index: ii };
    }
  }
  return null;
}

export function renderSheet(state, trip, plan) {
  const sheet = state.sheet;
  if (!sheet) return '';
  const found = findItem(plan, sheet.day, sheet.itemId);
  if (!found) return '';
  const day = found.day;
  const item = found.item;
  const place = dp.getPlace(plan, item.placeId);
  if (!place) return '';
  const prevItem = found.index > 0 ? day.items[found.index - 1] : null;
  const prevPlace = prevItem ? dp.getPlace(plan, prevItem.placeId) : null;
  const b = dp.getBadge(place);
  const isTemplate = place.dataSource === DATA_SOURCE.PLACEHOLDER;

  if (sheet.mode === 'swap') {
    const usedIds = {};
    for (let di = 0; di < plan.days.length; di++) {
      for (let ii = 0; ii < plan.days[di].items.length; ii++) {
        usedIds[plan.days[di].items[ii].placeId] = true;
      }
    }
    const cands = dp.getSwapCandidates(plan, place, { usedIds: usedIds, slot: item.slot });
    const candHtml = cands.length
      ? cands.map(function (p) {
        const inUse = usedIds[p.id] ? '<span class="cand-used">이미 일정에 포함</span>' : '';
        return '<div class="cand-card">' +
          '<div class="cand-main"><div class="cand-top"><strong>' + esc(cleanName(p.name)) + '</strong>' + badge(p.indoor ? '실내' : '야외', p.indoor ? 'live' : 'muted') + inUse + '</div>' +
          '<p class="cand-desc">' + esc(p.desc) + '</p>' +
          '<p class="cand-meta">' + esc(p.category) + ' · ' + fmtKRW(p.price) + ' / ' + esc(p.priceNote) + ' · 체류 ' + p.durationMin + '분 · ' + (p.bookingRequired ? '예약 필요' : '예약 없이 방문') + '</p></div>' +
          '<button class="btn btn-gold btn-sm" data-action="do-swap" data-day="' + day.day + '" data-item="' + esc(item.id) + '" data-place="' + esc(p.id) + '">이 장소로 교체</button>' +
          '</div>';
      }).join('')
      : '<div class="empty-card"><p><strong>교체 후보가 없습니다.</strong></p><p class="muted">TourAPI 연동 후 같은 지역·같은 유형의 실제 후보가 표시됩니다.</p></div>';

    return '<div class="sheet-layer">' +
      '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="장소 교체">' +
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-eyebrow">같은 지역 · 같은 유형</span><h2 class="sheet-title">장소 교체</h2><p class="sheet-sub">현재: ' + esc(cleanName(place.name)) + ' (' + esc(place.category) + ')</p></div>' +
      '<button class="icon-btn" data-action="close-sheet" aria-label="닫기">✕</button></div>' +
      '<p class="notice-small">교체하면 나머지 일정은 그대로 두고 총 예상 비용·이동 거리·시간·점수를 자동 재계산합니다.</p>' +
      '<div class="cand-list">' + candHtml + '</div>' +
      '<div class="sheet-actions"><button class="btn btn-outline btn-block" data-action="back-to-detail" data-day="' + day.day + '" data-item="' + esc(item.id) + '">‹ 장소 상세로 돌아가기</button></div>' +
      '</div></div>';
  }

  const linksList = isTemplate
    ? [
      { key: 'naver', label: '네이버 검색', sub: '지역 + 유형으로 검색', url: links.naverSearchUrl(links.getSearchQuery(place)) },
      { key: 'kakao', label: '카카오맵 검색', sub: '지역 + 유형으로 검색', url: links.kakaoMapSearchUrl(place) },
      { key: 'review', label: '리뷰 검색', sub: '네이버 검색', url: links.reviewSearchUrl(place) }
    ]
    : links.getPlaceLinks(place, prevPlace);

  const isTourApi = place.dataSource === DATA_SOURCE.TOURAPI;
  const td = place.tourDetail || null;

  const linkHtml = linksList.map(function (l) {
    return '<a class="ext-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(l.label) + '</strong><span>' + esc(l.sub) + '</span><em>↗</em></a>';
  }).join('');

  return '<div class="sheet-layer">' +
    '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-label="장소 상세">' +
    '<div class="sheet-handle"></div>' +
    '<div class="sheet-head">' +
    '<div><span class="cat-badge">' + catIcon(place.category) + ' ' + esc(place.category) + ' · ' + esc(SLOT_LABELS[item.slot] || item.slot) + '</span>' +
    '<h2 class="sheet-title">' + esc(cleanName(place.name)) + '</h2>' +
    '<div class="sheet-badges">' + badge(b.label, b.kind) + (item.rainyReplaced ? badge('비 오는 날 실내 대체', 'rain') : '') + (place.bookingRequired ? badge('예약 필요', 'gold') : badge('예약 없이 방문 가능', 'muted')) + '</div></div>' +
    '<button class="icon-btn" data-action="close-sheet" aria-label="닫기">✕</button>' +
    '</div>' +
    '<p class="sheet-desc">' + esc(place.desc) + '</p>' +
    '<div class="sheet-info">' +
    '<div class="info-row"><span>주소</span><strong>' + esc(place.address) + '</strong></div>' +
    '<div class="info-row"><span>일정</span><strong>' + day.day + '일차 ' + esc(item.startTime) + ' · ' + (place.category === '숙소' ? '1박' : '체류 ' + item.durationMin + '분') + ' · 예상 ' + fmtKRW(item.cost) + '</strong></div>' +
    '<div class="info-row"><span>가격</span><strong>' + fmtKRW(place.price) + ' · ' + esc(place.priceNote) + '</strong></div>' +
    '<div class="info-row"><span>예약</span><strong>' + esc(place.bookingNote) + '</strong></div>' +
    (isTemplate
      ? '<div class="info-row"><span>영업시간</span><strong>정보 확인 필요</strong></div>'
      : (isTourApi
        ? '<div class="info-row"><span>운영시간</span><strong>' + esc(td && td.hours ? td.hours : (td ? 'TourAPI 운영시간 정보 없음' : 'TourAPI 상세 정보 불러오는 중…')) + '</strong></div>' +
          (td && td.restDate ? '<div class="info-row"><span>휴무일</span><strong>' + esc(td.restDate) + '</strong></div>' : '') +
          (td && td.admission ? '<div class="info-row"><span>이용요금</span><strong>' + esc(td.admission) + '</strong></div>' : '') +
          (td && td.parking ? '<div class="info-row"><span>주차</span><strong>' + esc(td.parking) + '</strong></div>' : '') +
          (td && td.firstMenu ? '<div class="info-row"><span>대표메뉴</span><strong>' + esc(td.firstMenu) + '</strong></div>' : '') +
          (td && td.eventPeriod ? '<div class="info-row"><span>행사기간</span><strong>' + esc(td.eventPeriod) + '</strong></div>' : '') +
          (td && (td.infoCenter || place.tel) ? '<div class="info-row"><span>문의</span><strong>' + esc(td.infoCenter || place.tel) + '</strong></div>' : '') +
          (td && td.homepageUrl ? '<div class="info-row"><span>홈페이지</span><strong><a href="' + esc(td.homepageUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(td.homepageUrl) + '</a></strong></div>' : '')
        : '<div class="info-row"><span>영업시간·메뉴</span><strong>샘플 데이터 — 방문 전 실제 정보 확인 필요</strong></div>')) +
    (place.tags && place.tags.length ? '<div class="info-tags">' + place.tags.map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
    '</div>' +
    '<div class="link-grid">' + linkHtml + '</div>' +
    (isTemplate
      ? '<p class="notice-small">이 장소는 "정보 확인 필요" 템플릿 슬롯입니다. TourAPI 연동 후 실제 장소 정보와 링크가 채워지고, 지금 링크는 지역+유형 검색으로 연결됩니다.</p>'
      : (isTourApi
        ? '<p class="notice-small">TourAPI(한국관광공사) 실데이터 기준입니다. 요금·운영정보는 방문 전 한 번 더 확인하세요.</p>'
        : '<p class="notice-small">외부 링크는 새 창에서 열립니다. 샘플 데이터 기준의 검색 링크이므로 실제 업체·영업 정보는 검색 결과에서 확인하세요.</p>')) +
    '<div class="sheet-actions">' +
    (isTemplate
      ? '<p class="notice-small">장소 교체는 TourAPI 연동 후 같은 유형의 실제 후보로 제공됩니다.</p>'
      : '<button class="btn btn-outline" data-action="open-swap" data-day="' + day.day + '" data-item="' + esc(item.id) + '">장소 교체</button>') +
    '<button class="btn btn-gold" data-action="close-sheet">닫기</button>' +
    '</div>' +
    '</div></div>';
}

// ---------- 경비 계산 화면 ----------
export function renderBudget(state, trip, plan) {
  const c = plan.computed;
  const cats = [
    ['숙박', c.categories.lodging],
    ['식비', c.categories.food],
    ['교통', c.categories.transport],
    ['입장료', c.categories.admission],
    ['체험', c.categories.activity],
    ['기타', c.categories.misc]
  ];
  const catRows = cats.map(function (row) {
    const pct = c.totalCost > 0 ? Math.round((row[1] / c.totalCost) * 100) : 0;
    const width = Math.max(row[1] > 0 ? 3 : 0, pct);
    return '<div class="cat-trow">' +
      '<span class="cat-tlabel">' + esc(row[0]) + '</span>' +
      '<div class="bar"><span class="bar-fill" style="width:' + width + '%"></span></div>' +
      '<strong class="cat-tamt">' + fmtKRW(row[1]) + '</strong>' +
      '<small class="cat-tpct">' + pct + '%</small>' +
      '</div>';
  }).join('');

  const budgetPct = c.budget > 0 ? Math.min(100, Math.round((c.totalCost / c.budget) * 100)) : 0;
  const bookedPct = c.totalCost > 0 ? Math.round((c.bookedCost / c.totalCost) * 100) : 0;
  const maxDay = Math.max.apply(null, c.daily.map(function (d) { return d.cost; }).concat([1]));
  const dayRows = c.daily.map(function (d) {
    const w = Math.max(d.cost > 0 ? 4 : 0, Math.round((d.cost / maxDay) * 100));
    return '<div class="day-cost-row"><div class="day-cost-head"><span>' + d.day + '일차' + (d.date ? ' (' + formatDateKR(d.date) + ')' : '') + '</span><strong>' + fmtKRW(d.cost) + '</strong></div>' +
      '<div class="bar"><span class="bar-fill bar-fill-beige" style="width:' + w + '%"></span></div>' +
      '<div class="day-cost-sub">' + (c.hasCoords ? '이동 ' + d.distanceKm.toFixed(1) + 'km · ' + d.travelMin + '분' : '이동 정보 확인 필요') + ' · 예약 완료 ' + fmtKRW(d.bookedCost) + '</div></div>';
  }).join('');

  const budgetStatus = c.budget <= 0
    ? '<strong class="bkpi-status is-none">미입력</strong><small>초과 여부를 표시합니다</small>'
    : (c.isOverBudget
      ? '<strong class="bkpi-status is-over">초과 ' + fmtKRW(c.totalCost - c.budget) + '</strong><small>예산 ' + fmtKRW(c.budget) + '</small>'
      : '<strong class="bkpi-status is-ok">예산 내</strong><small>여유 ' + fmtKRW(c.budgetDiff) + '</small>');
  const peopleDetail = '성인 ' + trip.input.adults + '명' + (trip.input.children > 0 ? ' · 어린이 ' + trip.input.children + '명' : '');

  return '<section class="view view-budget">' +
    topBar({ title: '경비 자동 계산', back: 'detail', right: '<button class="btn btn-sm btn-outline" data-nav="bookings">예약 관리</button>' }) +
    '<main class="page-body">' +
    '<div class="plan-mini"><span class="badge badge-' + (plan.liveSource === DATA_SOURCE.TOURAPI ? 'live' : (plan.dataMode === 'sample' ? 'sample' : 'warn')) + '">' + (plan.liveSource === DATA_SOURCE.TOURAPI ? 'TourAPI 실데이터' : (plan.dataMode === 'sample' ? '샘플 데이터' : '정보 확인 필요')) + '</span><strong>' + esc(plan.name) + '</strong></div>' +

    '<div class="budget-hero">' +
    '<div class="budget-hero-top">' +
    '<span class="budget-label">총 예상액</span>' +
    '<strong class="budget-total">' + fmtKRW(c.totalCost) + '</strong>' +
    '<span class="budget-sub">' + c.people + '명 기준 · 숙박 ' + c.rooms + '실</span>' +
    '</div>' +
    '<div class="budget-kpis">' +
    '<div class="bkpi"><span>1인당</span><strong>' + fmtKRW(c.perPersonCost) + '</strong><small>' + esc(peopleDetail) + '</small></div>' +
    '<div class="bkpi"><span>예산 상태</span>' + budgetStatus + '</div>' +
    '<div class="bkpi"><span>예약 완료</span><strong>' + c.bookingDoneCount + ' / ' + c.bookingRequiredCount + '</strong><small>' + fmtKRW(c.bookedCost) + ' 완료</small></div>' +
    '</div>' +
    (c.budget > 0
      ? '<div class="budget-bar-wrap"><div class="budget-bar-label"><span>예상 지출 ' + budgetPct + '%</span><span>예산 ' + fmtKRW(c.budget) + '</span></div><div class="budget-bar"><span class="budget-bar-fill ' + (c.isOverBudget ? 'over' : '') + '" style="width:' + budgetPct + '%"></span></div></div>'
      : '<p class="notice-small light">예산을 입력하면 초과 여부를 표시합니다.</p>') +
    '</div>' +

    '<div class="panel">' +
    '<div class="panel-head"><h3>카테고리별 지출</h3><span class="badge badge-muted">샘플 단가 추정</span></div>' +
    '<div class="cat-table">' + catRows + '</div>' +
    '<div class="cat-total"><span>합계</span><strong>' + fmtKRW(c.totalCost) + '</strong></div>' +
    '</div>' +

    '<div class="panel">' +
    '<div class="panel-head"><h3>예약 완료 vs 미예약</h3><button class="link-btn" data-nav="bookings">예약 관리 ›</button></div>' +
    '<div class="stack-bar"><span class="stack-booked" style="width:' + bookedPct + '%"></span><span class="stack-unbooked" style="width:' + (100 - bookedPct) + '%"></span></div>' +
    '<div class="two-col">' +
    '<div class="mini-card"><span class="mini-label"><i class="dot dot-gold"></i>예약 완료 금액</span><strong>' + fmtKRW(c.bookedCost) + '</strong><small>' + c.bookingDoneCount + '/' + c.bookingRequiredCount + '건 완료</small></div>' +
    '<div class="mini-card"><span class="mini-label"><i class="dot dot-beige"></i>미예약 예상 금액</span><strong>' + fmtKRW(c.unbookedCost) + '</strong><small>예약 필요 ' + (c.bookingRequiredCount - c.bookingDoneCount) + '건 포함</small></div>' +
    '</div>' +
    '<p class="field-hint">예약 관리 화면의 [예약 완료] 토글과 실시간으로 연동됩니다.</p>' +
    '</div>' +

    '<div class="panel">' +
    '<div class="panel-head"><h3>날짜별 예상 지출</h3><span class="badge badge-muted">일정 항목 합계</span></div>' +
    '<div class="day-cost-list">' + dayRows + '</div>' +
    '<p class="field-hint">일차별 지출은 그날 일정 항목(숙박·식비·입장료·체험) 합계이며, 교통비와 기타(8%)는 전체 총액에만 포함됩니다.</p>' +
    '</div>' +

    '<p class="footnote center">모든 금액은 샘플 단가 기반 추정치입니다. 어린이 요금은 성인과 동일하게 추정했으며 실제 요금은 현장·예약처에서 확인하세요.</p>' +
    '</main>' +
    '</section>';
}

// ---------- 예약 통합 화면 ----------
export function renderBookings(state, trip, plan) {
  const items = [];
  for (let di = 0; di < plan.days.length; di++) {
    const day = plan.days[di];
    for (let ii = 0; ii < day.items.length; ii++) {
      const it = day.items[ii];
      const place = dp.getPlace(plan, it.placeId);
      if (!place) continue;
      items.push({ day: day, item: it, place: place });
    }
  }
  const required = items.filter(function (x) { return x.place.bookingRequired; });
  const noNeed = items.filter(function (x) { return !x.place.bookingRequired; });
  const c = plan.computed;
  const pct = required.length ? Math.round((c.bookingDoneCount / required.length) * 100) : 100;

  const reqHtml = required.map(function (x) {
    const place = x.place;
    const it = x.item;
    const b = dp.getBadge(place);
    const isTemplate = place.dataSource === DATA_SOURCE.PLACEHOLDER;
    return '<div class="booking-card' + (it.booked ? ' done' : '') + '">' +
      '<div class="booking-top"><div class="booking-title"><span class="cat-ico">' + catIcon(place.category) + '</span><strong>' + esc(cleanName(place.name)) + '</strong>' + badge(place.category, 'cat') + badge(b.label, b.kind) + '</div>' +
      '<label class="switch small" aria-label="예약 완료 토글"><input type="checkbox" data-action="toggle-booked" data-day="' + x.day.day + '" data-item="' + esc(it.id) + '"' + (it.booked ? ' checked' : '') + '><span class="slider"></span></label></div>' +
      '<div class="booking-meta">' + x.day.day + '일차 ' + esc(it.startTime) + ' · ' + fmtKRW(it.cost) + ' · ' + esc(place.bookingNote) + '</div>' +
      '<div class="booking-row">' +
      '<a class="btn btn-outline btn-sm" href="' + esc(links.bookingSearchUrl(place)) + '" target="_blank" rel="noopener noreferrer">' + (isTemplate ? '검색으로 찾기' : '예약처 검색') + ' ↗</a>' +
      '<input class="input booking-input" type="text" data-action="booking-number" data-day="' + x.day.day + '" data-item="' + esc(it.id) + '" value="' + esc(it.bookingNumber || '') + '" placeholder="예약번호 입력 · 저장" maxlength="40"' + (it.booked ? '' : ' disabled') + '>' +
      '</div>' +
      (it.booked
        ? '<div class="booking-done-line">✓ 예약 완료' + (it.bookingNumber ? ' · 예약번호 <strong>' + esc(it.bookingNumber) + '</strong>' : ' · 예약번호 미입력') + '</div>'
        : '<div class="booking-wait-line">[예약 완료] 토글을 켜면 예약번호를 입력할 수 있습니다.</div>') +
      '</div>';
  }).join('');

  const noNeedHtml = noNeed.map(function (x) {
    return '<div class="no-booking-row"><span class="cat-ico">' + catIcon(x.place.category) + '</span><div><strong>' + esc(cleanName(x.place.name)) + '</strong><small>' + x.day.day + '일차 ' + esc(x.item.startTime) + ' · ' + fmtKRW(x.item.cost) + ' · 예약 없이 방문 가능 (샘플 기준)</small></div>' +
      '<a class="ext-mini" href="' + esc(links.naverMapSearchUrl(x.place)) + '" target="_blank" rel="noopener noreferrer">지도 ↗</a></div>';
  }).join('');

  return '<section class="view view-bookings">' +
    topBar({ title: '예약 통합 관리', back: 'detail', right: '<button class="btn btn-sm btn-outline" data-nav="budget">경비 보기</button>' }) +
    '<main class="page-body">' +
    '<div class="plan-mini"><span class="badge badge-' + (plan.liveSource === DATA_SOURCE.TOURAPI ? 'live' : (plan.dataMode === 'sample' ? 'sample' : 'warn')) + '">' + (plan.liveSource === DATA_SOURCE.TOURAPI ? 'TourAPI 실데이터' : (plan.dataMode === 'sample' ? '샘플 데이터' : '정보 확인 필요')) + '</span><strong>' + esc(plan.name) + '</strong></div>' +

    '<div class="panel booking-summary">' +
    '<div class="booking-summary-top"><div><span class="bs-label">예약 진행률</span><strong>' + c.bookingDoneCount + ' / ' + required.length + '건 완료</strong></div><span class="badge badge-gold">' + fmtKRW(c.bookedCost) + ' 예약 완료</span></div>' +
    '<div class="bar"><span class="bar-fill" style="width:' + pct + '%"></span></div>' +
    '<div class="bs-kpis">' +
    '<div><span>예약 필요</span><b>' + required.length + '건</b></div>' +
    '<div><span>예약 완료</span><b>' + c.bookingDoneCount + '건</b></div>' +
    '<div><span>예약 없이</span><b>' + noNeed.length + '건</b></div>' +
    '</div>' +
    '<p class="field-hint">토글·예약번호는 즉시 저장되며, 경비 화면의 예약 완료 금액과 실시간 연동됩니다.</p>' +
    '</div>' +

    '<h3 class="group-title">예약 필요 <span class="count-pill">' + required.length + '</span></h3>' +
    (required.length ? '<div class="booking-list">' + reqHtml + '</div>' : '<div class="empty-card"><p>예약이 필요한 항목이 없습니다.</p></div>') +

    '<h3 class="group-title">예약 없이 방문 가능 <span class="count-pill">' + noNeed.length + '</span></h3>' +
    (noNeed.length ? '<div class="no-booking-list">' + noNeedHtml + '</div>' : '<div class="empty-card"><p>표시할 항목이 없습니다.</p></div>') +

    '<p class="footnote center">예약 필요 여부·참고 문구는 샘플 데이터 기준입니다. 실제 예약 가능 여부와 요금은 예약처에서 확인하세요.</p>' +
    '</main>' +
    '</section>';
}

// ---------- 나의 여행 ----------
function checklistPanel(trip) {
  const list = trip.checklist || [];
  const done = list.filter(function (c) { return c.checked; }).length;
  const items = list.map(function (c) {
    return '<li class="check-item' + (c.checked ? ' done' : '') + '">' +
      '<label class="check-row"><input type="checkbox" data-action="toggle-check" data-trip-id="' + esc(trip.id) + '" data-check-id="' + esc(c.id) + '"' + (c.checked ? ' checked' : '') + '><span>' + esc(c.text) + '</span></label>' +
      '<button class="icon-btn small" data-action="delete-check" data-trip-id="' + esc(trip.id) + '" data-check-id="' + esc(c.id) + '" aria-label="삭제">✕</button>' +
      '</li>';
  }).join('');
  return '<div class="checklist-panel">' +
    '<div class="panel-head"><h4>준비물 체크리스트</h4><span class="count-pill">' + done + '/' + list.length + '</span></div>' +
    '<ul class="checklist">' + items + '</ul>' +
    '<form class="add-check-form" data-form="add-check" data-trip-id="' + esc(trip.id) + '">' +
    '<input class="input" type="text" name="checkText" placeholder="준비물 직접 추가 (예: 우산, 멀미약)" maxlength="40" autocomplete="off">' +
    '<button class="btn btn-outline btn-sm" type="submit">추가</button>' +
    '</form>' +
    '<p class="field-hint">기본 항목도 ✕로 삭제할 수 있고, 체크 상태는 이 기기에 자동 저장됩니다.</p>' +
    '</div>';
}

function tripCard(trip, ui) {
  const inp = trip.input;
  const dates = trip.dates && trip.dates.length ? formatDateKR(trip.dates[0]) + ' ~ ' + formatDateKR(trip.dates[trip.dates.length - 1]) : '';
  const planSel = (trip.plans || []).filter(function (p) { return p.id === trip.selectedPlanId; })[0] || (trip.plans || [])[0];
  const total = planSel && planSel.computed ? planSel.computed.totalCost : 0;
  const concepts = (trip.plans || []).map(function (p) { return CONCEPTS[p.concept] ? CONCEPTS[p.concept].label : ''; }).filter(Boolean).join(' · ');
  const checklist = trip.checklist || [];
  const done = checklist.filter(function (c) { return c.checked; }).length;

  return '<article class="trip-card">' +
    '<div class="trip-card-head">' +
    '<div class="trip-card-title"><span class="badge badge-' + (trip.isSampleRegion ? 'sample' : 'warn') + '">' + (trip.isSampleRegion ? '샘플 데이터' : '템플릿 · 정보 확인 필요') + '</span>' +
    '<h3>' + esc(trip.destinationName) + ' · ' + tripLengthLabel(trip) + '</h3>' +
    '<p class="trip-meta">' + esc(dates) + ' · 성인 ' + inp.adults + '명' + (inp.children > 0 ? ' · 어린이 ' + inp.children + '명' : '') + '</p>' +
    '<p class="trip-meta">' + esc(concepts) + '</p>' +
    '<p class="trip-meta muted">최근 저장 ' + esc(formatSavedAt(trip.updatedAt)) + '</p></div>' +
    '<div class="trip-price"><span>예상 비용</span><strong>' + fmtKRW(total) + '</strong></div>' +
    '</div>' +
    '<div class="trip-actions">' +
    '<button class="btn btn-gold btn-sm" data-action="open-trip" data-trip-id="' + esc(trip.id) + '">이어 보기</button>' +
    '<button class="btn btn-outline btn-sm" data-action="toggle-checklist" data-trip-id="' + esc(trip.id) + '">준비물 ' + done + '/' + checklist.length + '</button>' +
    '<button class="btn btn-outline btn-sm" data-action="open-share" data-trip-id="' + esc(trip.id) + '">공유</button>' +
    '<button class="btn btn-ghost btn-sm" data-action="ask-delete-trip" data-trip-id="' + esc(trip.id) + '">삭제</button>' +
    '</div>' +
    (ui && ui.deleteConfirmId === trip.id
      ? '<div class="confirm-row"><span>이 여행을 삭제할까요? 되돌릴 수 없습니다.</span><div><button class="btn btn-danger btn-sm" data-action="delete-trip" data-trip-id="' + esc(trip.id) + '">삭제하기</button><button class="btn btn-outline btn-sm" data-action="cancel-delete-trip">취소</button></div></div>'
      : '') +
    (ui && ui.checklistOpenId === trip.id ? checklistPanel(trip) : '') +
    '</article>';
}

function formatSavedAt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
}

export function renderTrips(state) {
  const trips = state.trips || [];
  const ui = state.ui || {};
  const storageOk = state.storageAvailable !== false;
  return '<section class="view view-trips">' +
    topBar({ title: '나의 여행', right: '<button class="btn btn-sm btn-gold" data-nav="create">+ 새 여행</button>' }) +
    '<main class="page-body">' +
    (storageOk ? '' : '<div class="notice notice-warn">이 브라우저에서는 localStorage를 사용할 수 없어 저장이 유지되지 않습니다.</div>') +
    '<p class="lead">생성·수정한 여행이 이 기기(localStorage)에 저장됩니다. 준비물 체크리스트와 동행자 공유도 여기서 할 수 있습니다.</p>' +
    (trips.length
      ? '<div class="trip-list">' + trips.map(function (t) { return tripCard(t, ui); }).join('') + '</div>'
      : '<div class="empty-card"><div class="empty-icon">🧳</div><p><strong>아직 저장한 여행이 없습니다.</strong></p><p class="muted">"만들기"에서 여행을 만든 뒤 상세 화면의 [여행 저장]을 누르면 여기에 보관됩니다.</p><button class="btn btn-gold btn-sm" data-nav="create">딸깍! 여행 만들기</button></div>') +
    '</main>' +
    '</section>';
}

// ---------- 공유 모달 ----------
export function renderShareModal(state, trip, text, canNativeShare) {
  return '<div class="modal-layer">' +
    '<div class="sheet-backdrop" data-action="close-share"></div>' +
    '<div class="modal" role="dialog" aria-modal="true" aria-label="여행 공유">' +
    '<div class="sheet-head"><div><span class="sheet-eyebrow">동행자에게 보내기</span><h2 class="sheet-title">여행 공유</h2></div><button class="icon-btn" data-action="close-share" aria-label="닫기">✕</button></div>' +
    '<p class="notice-small">아래 일정 요약을 복사해 동행자에게 보내세요.</p>' +
    '<textarea class="share-text" id="share-text" rows="12" readonly>' + esc(text) + '</textarea>' +
    '<div class="share-actions">' +
    '<button class="btn btn-gold btn-block" data-action="copy-share">클립보드에 복사</button>' +
    (canNativeShare
      ? '<button class="btn btn-outline btn-block" data-action="native-share">기기 공유 시트 열기 (Web Share)</button>'
      : '<p class="notice-small">이 브라우저는 Web Share API를 지원하지 않아 클립보드 복사만 제공합니다.</p>') +
    '</div>' +
    '<button class="btn btn-ghost btn-block" data-action="close-share">닫기</button>' +
    '</div></div>';
}

// ---------- 가이드 화면 ----------
export function renderGuide(state) {
  const list = dp.getConnectionStatus();
  const kakaoOn = isKakaoMapReady();
  const proxyOn = dp.isProxyConfigured();
  const cards = list.map(function (s) {
    const cls = s.status === 'active' ? 'status-active' : (s.status === 'configured' ? 'status-config' : 'status-off');
    return '<article class="status-card ' + cls + '">' +
      '<div class="status-card-head"><h3>' + esc(s.name) + '</h3><span class="status-pill">' + esc(s.statusLabel) + '</span></div>' +
      '<p class="status-summary">' + esc(s.summary) + '</p>' +
      (s.reason ? '<div class="status-block"><span>미연동 이유</span><p>' + esc(s.reason) + '</p></div>' : '') +
      '<div class="status-block"><span>지금 대안 / 안내</span><p>' + esc(s.alternative) + '</p></div>' +
      '<a class="doc-link" href="' + esc(s.docs) + '" target="_blank" rel="noopener noreferrer">관련 설계 문서 보기 ↗</a>' +
      '</article>';
  }).join('');

  const legend = [
    ['샘플 데이터', 'sample', 'Phase 1 로컬 샘플 — 가격·영업정보는 예시'],
    ['정보 확인 필요', 'warn', 'TourAPI 연동 전 템플릿 슬롯 (실제 장소 아님)'],
    ['TourAPI·카카오 실데이터', 'live', 'Phase 2에서 연결되는 실제 장소 데이터'],
    ['LLM 교차 확인', 'verified', 'Phase 2: LLM이 사실 여부를 교차 확인한 데이터'],
    ['사용자 입력', 'user', '사용자가 직접 추가한 장소']
  ].map(function (r) { return '<div class="legend-row">' + badge(r[0], r[1]) + '<span>' + esc(r[2]) + '</span></div>'; }).join('');

  return '<section class="view view-guide">' +
    topBar({ title: '가이드 · 연결 상태', right: '<span class="badge badge-gold">' + esc(CONFIG.APP_VERSION) + '</span>' }) +
    '<main class="page-body">' +
    '<p class="lead">지금 이 앱이 어떤 데이터로 동작하는지, 무엇이 아직 연결되지 않았는지 정직하게 보여 드립니다. 연결에는 API 키가 필요하고, 키는 <strong>config.js 또는 서버리스 프록시</strong>에만 둡니다.</p>' +

    '<h3 class="group-title">현재 연결 상태</h3>' +
    '<div class="status-list">' + cards + '</div>' +

    '<h3 class="group-title">데이터 출처 배지 규칙</h3>' +
    '<div class="panel legend-panel">' + legend + '</div>' +

    '<h3 class="group-title">지금 되는 것 / Phase 2에서 연결되는 것</h3>' +
    '<div class="panel">' +
    '<div class="two-col two-col-list">' +
    '<div class="mini-card"><span class="mini-label">지금 되는 것 (Phase 1)</span><ul class="ticks"><li>5개 지역 샘플 데이터 3콘셉트 일정 생성</li><li>Haversine 기반 동선·이동시간·비용 계산</li><li>100점 7항목 완성도 점수</li><li>장소 교체·비 오는 날 실내 보기 재계산</li><li>경비·예약 관리·localStorage 저장</li><li>준비물 체크리스트·공유 텍스트</li>' + (proxyOn ? '<li>TourAPI 프록시(/api/tourapi) 실데이터 어댑터(실패 시 샘플 폴백)</li>' : '') + (kakaoOn ? '<li>카카오맵 실지도(번호 마커·경로선, 실패 시 SVG 폴백)</li>' : '<li>SVG 동선 미리보기</li>') + '<li>PWA 오프라인 캐시</li></ul></div>' +
    '<div class="mini-card"><span class="mini-label">Phase 2에서 연결</span><ul class="ticks">' + (proxyOn ? '' : '<li>TourAPI 전국 실제 장소·운영정보 (프록시)</li>') + (kakaoOn ? '' : '<li>카카오맵 JS SDK 실제 지도 (config.js)</li>') + '<li>기상청 단기예보 연동 자동 실내 대체</li><li>LLM 일정 조정·장소 검증 (프록시)</li><li>Supabase 저장·기기 간 동기화</li><li>Android TWA/Capacitor 앱 포장</li></ul></div>' +
    '</div></div>' +

    '<div class="panel doc-panel">' +
    '<div class="panel-head"><h3>설계 문서</h3><span class="badge badge-muted">프로젝트 docs/</span></div>' +
    '<a class="doc-link" href="docs/01-architecture.md" target="_blank" rel="noopener noreferrer">01. 전체 시스템 아키텍처 ↗</a>' +
    '<a class="doc-link" href="docs/02-wireframes-and-flows.md" target="_blank" rel="noopener noreferrer">02. 화면 구성도와 사용자 흐름 ↗</a>' +
    '<a class="doc-link" href="docs/03-database-schema.md" target="_blank" rel="noopener noreferrer">03. 데이터베이스 설계 (data_source) ↗</a>' +
    '<a class="doc-link" href="docs/04-api-and-cost.md" target="_blank" rel="noopener noreferrer">04. API 목록과 예상 비용 · 발급 절차 ↗</a>' +
    '<a class="doc-link" href="docs/05-roadmap.md" target="_blank" rel="noopener noreferrer">05. 1~11단계 개발 로드맵 ↗</a>' +
    '</div>' +

    '<p class="footnote center">딸깍여행 V2.0 · ' + esc(CONFIG.APP_VERSION) + ' · 설정: config.js' + (kakaoOn ? ' (카카오맵 JS 키 연결됨)' : '') + (proxyOn ? ' (TourAPI 프록시 설정됨)' : (kakaoOn ? '' : ' (키 없음, 빈 값)')) + '</p>' +
    '</main>' +
    '</section>';
}

// ---------- 토스트 ----------
export function renderToast(state) {
  if (!state.toast) return '';
  return '<div class="toast" role="status">' + esc(state.toast.message) + '</div>';
}
