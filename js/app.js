// ============================================================
// 딸깍여행 V2.0 — 앱 컨트롤러 (Phase 1 PWA)
// ------------------------------------------------------------
// 상태 관리 · 화면 전환 · 이벤트 위임 · 저장/불러오기 · PWA 등록
// ============================================================

import { CONCEPTS, REGIONS, REGION_ORDER, DATA_SOURCE, SLOT_LABELS } from './data/sampleData.js';
import * as dp from './services/dataProvider.js';
import * as planner from './services/planner.js';
import * as storage from './services/storage.js';
import * as ui from './ui/components.js';
import { isKakaoMapReady, renderKakaoMap } from './services/mapAdapter.js';
import { CONFIG } from '../config.js';

// ---------- 상태 ----------
const state = {
  view: 'home',
  input: planner.defaultInput(),
  daysPreview: 0,
  nightsPreview: 0,
  createAccordionOpen: false,
  trips: [],
  draftTrip: null,
  activePlanId: null,
  activeDay: 1,
  mapOpen: false,
  focusPlanId: null,
  sheet: null,
  ui: { deleteConfirmId: null, checklistOpenId: null },
  share: null,
  toast: null,
  generating: false,
  storageAvailable: true
};

let toastTimer = null;

// ---------- 초기화 ----------
function init() {
  state.storageAvailable = storage.isStorageAvailable();
  state.trips = storage.listTrips();
  state.input = planner.defaultInput();
  setDefaultDates();
  // PWA 바로가기(#create) 진입 지원
  if (location.hash === '#create') state.view = 'create';
  bindEvents();
  registerServiceWorker();
  render({ scrollTop: true });
}

function setDefaultDates() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today.getTime());
  start.setDate(start.getDate() + 7);
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 2);
  state.input.startDate = planner.toDateStr(start);
  state.input.endDate = planner.toDateStr(end);
  state.daysPreview = 3;
  state.nightsPreview = 2;
}

function refreshTrips() {
  state.trips = storage.listTrips();
}

function activePlan() {
  if (!state.draftTrip) return null;
  const p = planner.getPlan(state.draftTrip, state.activePlanId);
  if (p) return p;
  if (state.draftTrip.plans && state.draftTrip.plans.length) return state.draftTrip.plans[0];
  return null;
}

// ---------- 렌더 ----------
function render(options) {
  const o = options || {};
  const prevScroll = window.scrollY;
  const app = document.getElementById('app');
  if (!app) return;
  let html = '';

  // 가드: 데이터가 필요한 화면
  if ((state.view === 'plans' || state.view === 'detail' || state.view === 'budget' || state.view === 'bookings') && !state.draftTrip) {
    state.view = 'home';
    refreshTrips();
  }

  switch (state.view) {
    case 'create':
      html = ui.renderCreate(state);
      break;
    case 'plans':
      html = ui.renderPlans(state, state.draftTrip);
      break;
    case 'detail':
      html = ui.renderDetail(state, state.draftTrip, activePlan());
      break;
    case 'budget':
      html = ui.renderBudget(state, state.draftTrip, activePlan());
      break;
    case 'bookings':
      html = ui.renderBookings(state, state.draftTrip, activePlan());
      break;
    case 'trips':
      html = ui.renderTrips(state);
      break;
    case 'guide':
      html = ui.renderGuide(state);
      break;
    case 'home':
    default:
      html = ui.renderHome(state);
      break;
  }

  let overlay = '';
  if (state.sheet && state.view === 'detail' && state.draftTrip) {
    overlay += ui.renderSheet(state, state.draftTrip, activePlan());
  }
  if (state.share) {
    const trip = state.trips.filter(function (t) { return t.id === state.share.tripId; })[0];
    if (trip) overlay += ui.renderShareModal(state, trip, state.share.text, canNativeShare());
  }

  app.innerHTML = html + overlay;
  app.insertAdjacentHTML('beforeend', ui.bottomNav(state.view));
  document.body.classList.toggle('no-scroll', !!(state.sheet || state.share));

  if (o.scrollTop) window.scrollTo(0, 0);
  else window.scrollTo(0, prevScroll);

  afterRender();
}

function afterRender() {
  // 카카오맵 실지도: config.js에 JS 키 + KAKAO_MAP_ENABLED=true 인 경우에만 동작
  // (상세 화면에서 🗺️ 동선 지도 보기를 펼쳤을 때 #kakao-map-canvas 가 렌더됩니다)
  if (state.view === 'detail' && state.draftTrip && isKakaoMapReady()) {
    const container = document.getElementById('route-map');
    const canvas = document.getElementById('kakao-map-canvas');
    const plan = activePlan();
    if (container && canvas && plan) {
      const day = plan.days.filter(function (d) { return d.day === (state.activeDay || 1); })[0] || plan.days[0];
      const points = [];
      if (day) {
        for (let i = 0; i < day.items.length; i++) {
          const place = dp.getPlace(plan, day.items[i].placeId);
          if (place && typeof place.lat === 'number' && typeof place.lng === 'number') {
            points.push({ name: place.name, lat: place.lat, lng: place.lng, isStay: place.category === '숙소' });
          }
        }
      }
      if (points.length) {
        renderKakaoMap(canvas, points).catch(function (err) {
          // 키·도메인 문제 등 SDK 로드 실패 시 정직하게 SVG 미리보기로 폴백
          if (!container.isConnected) return;
          const fallback = day ? ui.renderRouteMap(plan, day.day) : { hasCoords: false, svg: '', legend: '' };
          container.innerHTML = (fallback.hasCoords ? fallback.svg + '<div class="map-legend">' + fallback.legend + '</div>' : '') +
            '<p class="map-caption">카카오맵 SDK를 불러오지 못해 상대 좌표 동선 미리보기로 표시합니다. (사이트 도메인 등록을 확인하세요)</p>';
          const panel = container.closest ? container.closest('.panel') : null;
          const badgeEl = panel ? panel.querySelector('.panel-head .badge') : null;
          if (badgeEl) badgeEl.textContent = 'SVG 폴백';
          if (CONFIG.DEBUG) console.warn('[딸깍여행] 카카오맵 SDK 실패 → SVG 미리보기로 전환:', err);
        });
      }
    }
  }
}

// ---------- 내비게이션 ----------
function navigate(view) {
  if (state.view === 'create') syncCreateInputs();
  state.sheet = null;
  state.share = null;
  state.mapOpen = false;
  state.focusPlanId = null;

  if (view === 'home') {
    refreshTrips();
    state.view = 'home';
  } else if (view === 'create') {
    state.view = 'create';
  } else if (view === 'trips') {
    refreshTrips();
    state.view = 'trips';
  } else if (view === 'guide') {
    state.view = 'guide';
  } else if (view === 'plans') {
    state.view = state.draftTrip ? 'plans' : 'home';
  } else if (view === 'detail') {
    state.view = state.draftTrip ? 'detail' : 'home';
  } else if (view === 'budget' || view === 'bookings') {
    state.view = state.draftTrip ? view : 'home';
  } else {
    state.view = 'home';
  }
  render({ scrollTop: true });
}

// ---------- 토스트 ----------
function showToast(msg) {
  state.toast = { message: msg };
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    state.toast = null;
    const t = document.querySelector('.toast');
    if (t) t.remove();
  }, 2800);
}

// ---------- 입력 동기화 ----------
function el(id) { return document.getElementById(id); }

function syncCreateInputs() {
  if (el('input-origin')) state.input.origin = el('input-origin').value;
  if (el('input-destination')) state.input.destination = el('input-destination').value;
  if (el('input-start')) state.input.startDate = el('input-start').value;
  if (el('input-end')) state.input.endDate = el('input-end').value;
  if (el('input-budget')) state.input.budget = Number(el('input-budget').value) || 0;
  if (el('input-special')) state.input.special = el('input-special').value;
  updateNightsPreview();
}

function updateNightsPreview() {
  const s = state.input.startDate;
  const e = state.input.endDate;
  const diff = planner.diffDays(s, e);
  let text = '날짜를 선택하세요';
  let days = 0;
  let nights = 0;
  if (s && e) {
    if (diff < 0) {
      text = '귀가일이 출발일보다 빠릅니다';
      days = 0; nights = 0;
    } else {
      days = Math.min(diff + 1, 99);
      nights = Math.max(0, diff);
      text = nights > 0 ? nights + '박 ' + days + '일' : '당일 (' + days + '일)';
      if (days > planner.MAX_TRIP_DAYS) text = '최대 ' + planner.MAX_TRIP_DAYS + '일까지 설정할 수 있습니다';
    }
  }
  state.daysPreview = days;
  state.nightsPreview = nights;
  const pill = el('nights-pill');
  if (pill) {
    pill.textContent = text;
    pill.classList.toggle('warn', !!(s && e && (diff < 0 || days > planner.MAX_TRIP_DAYS)));
  }
}

function destinationHintText() {
  const regionKey = dp.resolveRegionKey(state.input.destination);
  if (regionKey) return '✓ ' + REGIONS[regionKey].name + ' — 샘플 장소 데이터로 실제 동선·비용을 계산합니다.';
  if (String(state.input.destination || '').trim()) return 'ⓘ 샘플 지역 외 — "구조 미리보기" 템플릿으로 생성됩니다 (정보 확인 필요 표시).';
  return '위 5개 지역은 엄선된 샘플 데이터로 생성됩니다. 다른 지역도 입력할 수 있습니다.';
}

function updateDestinationUI() {
  const regionKey = dp.resolveRegionKey(state.input.destination);
  const chips = document.querySelectorAll('[data-action="set-destination"]');
  for (let i = 0; i < chips.length; i++) {
    chips[i].classList.toggle('active', chips[i].getAttribute('data-region') === regionKey);
  }
  const hint = el('destination-hint');
  if (hint) hint.textContent = destinationHintText();
}

function updateBudgetHint() {
  const hint = el('budget-hint');
  if (hint) hint.textContent = ui.fmtKRW(state.input.budget) + ' 기준으로 예산 적합도를 평가합니다.';
  const chips = document.querySelectorAll('[data-action="set-budget"]');
  for (let i = 0; i < chips.length; i++) {
    chips[i].classList.toggle('active', Number(chips[i].getAttribute('data-amount')) === Number(state.input.budget));
  }
}

// ---------- 저장 헬퍼 ----------
function persistIfSaved() {
  if (!state.draftTrip) return false;
  if (!state.draftTrip.savedAt) return false;
  if (!storage.hasTrip(state.draftTrip.id)) return false;
  const res = storage.upsertTrip(state.draftTrip);
  if (res.ok) {
    state.draftTrip = res.trip;
    refreshTrips();
  }
  return res.ok;
}

function saveCurrentTrip() {
  if (!state.draftTrip) return;
  const trip = state.draftTrip;
  for (let i = 0; i < trip.plans.length; i++) planner.recalculatePlan(trip.plans[i], trip);
  trip.selectedPlanId = state.activePlanId || trip.selectedPlanId;
  const res = storage.upsertTrip(trip);
  if (res.ok) {
    state.draftTrip = res.trip;
    state.draftTrip.savedAt = state.draftTrip.savedAt || new Date().toISOString();
    refreshTrips();
    showToast('나의 여행에 저장했습니다. 새로고침해도 유지됩니다.');
  } else {
    showToast('저장에 실패했습니다. 브라우저 저장소를 확인해 주세요.');
  }
}

function loadTripForEdit(id) {
  const saved = storage.getTrip(id);
  if (!saved) { showToast('저장된 여행을 찾을 수 없습니다.'); refreshTrips(); return false; }
  const trip = storage.cloneTrip(saved);
  trip.input = Object.assign(planner.defaultInput(), trip.input || {});
  for (let i = 0; i < trip.plans.length; i++) planner.recalculatePlan(trip.plans[i], trip);
  trip.selectedPlanId = trip.selectedPlanId || (trip.plans[0] && trip.plans[0].id);
  state.draftTrip = trip;
  state.activePlanId = trip.selectedPlanId;
  state.activeDay = 1;
  state.mapOpen = false;
  state.focusPlanId = null;
  state.sheet = null;
  state.input = Object.assign(planner.defaultInput(), trip.input);
  state.daysPreview = trip.days;
  state.nightsPreview = trip.nights;
  storage.setLastOpened(trip.id);
  return true;
}

// ---------- 액션 처리 ----------
function handleAction(action, d, elm, event) {
  const plan = activePlan();
  const trip = state.draftTrip;

  switch (action) {
    case 'start-create': {
      if (state.view === 'create') syncCreateInputs();
      state.view = 'create';
      state.sheet = null;
      render({ scrollTop: true });
      break;
    }
    case 'pick-region': {
      const key = d.region;
      state.input = Object.assign({}, state.input, { destination: REGIONS[key] ? REGIONS[key].name : d.region });
      if (!state.input.startDate || !state.input.endDate) setDefaultDates();
      state.view = 'create';
      state.createAccordionOpen = false;
      render({ scrollTop: true });
      break;
    }
    case 'set-destination': {
      syncCreateInputs();
      state.input.destination = d.name || REGIONS[d.region].name;
      render();
      break;
    }
    case 'set-budget': {
      syncCreateInputs();
      state.input.budget = Number(d.amount) || 0;
      render();
      break;
    }
    case 'people': {
      const target = d.target;
      const delta = Number(d.delta) || 0;
      if (target === 'adults') {
        state.input.adults = Math.max(1, Math.min(9, (Number(state.input.adults) || 1) + delta));
        const v = el('adults-val'); if (v) v.textContent = state.input.adults;
      } else if (target === 'children') {
        state.input.children = Math.max(0, Math.min(6, (Number(state.input.children) || 0) + delta));
        const v = el('children-val'); if (v) v.textContent = state.input.children;
      }
      break;
    }
    case 'toggle-accordion': {
      syncCreateInputs();
      state.createAccordionOpen = !state.createAccordionOpen;
      render();
      break;
    }
    case 'set-choice': {
      syncCreateInputs();
      state.input[d.field] = d.value;
      render();
      break;
    }
    case 'toggle-multi': {
      syncCreateInputs();
      const field = d.field;
      const value = d.value;
      let list = (state.input[field] || []).slice();
      if (field === 'foodPref') {
        if (value === '아무거나') {
          list = ['아무거나'];
        } else {
          list = list.filter(function (v) { return v !== '아무거나'; });
          if (list.indexOf(value) >= 0) list = list.filter(function (v) { return v !== value; });
          else list.push(value);
          if (!list.length) list = ['아무거나'];
        }
      } else {
        if (list.indexOf(value) >= 0) list = list.filter(function (v) { return v !== value; });
        else list.push(value);
      }
      state.input[field] = list;
      render();
      break;
    }
    case 'generate': {
      generateTrip();
      break;
    }
    case 'open-plan': {
      if (!trip) return;
      state.activePlanId = d.planId;
      trip.selectedPlanId = d.planId;
      state.focusPlanId = d.planId;
      state.activeDay = 1;
      state.mapOpen = false;
      state.sheet = null;
      state.view = 'detail';
      render({ scrollTop: true });
      break;
    }
    case 'focus-plan': {
      if (!trip || !plan) return;
      state.activePlanId = d.planId;
      trip.selectedPlanId = d.planId;
      state.focusPlanId = d.planId;
      render();
      const card = document.getElementById('plan-' + d.planId);
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'toggle-map': {
      state.mapOpen = !state.mapOpen;
      render();
      break;
    }
    case 'toggle-rainy-btn': {
      if (!trip || !plan) return;
      const on = !plan.isRainyPreview;
      const changed = planner.applyRainyMode(plan, trip, on);
      persistIfSaved();
      render();
      if (on) {
        showToast(changed > 0
          ? '비 오는 날 실내 대체: ' + changed + '곳을 바꾸고 비용·동선을 다시 계산했습니다.'
          : '바꿀 수 있는 야외 일정이 없습니다.');
      } else {
        showToast('원래 일정으로 복구했습니다.');
      }
      break;
    }
    case 'set-day': {
      state.activeDay = Number(d.day) || 1;
      state.sheet = null;
      render();
      break;
    }
    case 'open-sheet': {
      state.sheet = { day: Number(d.day) || 1, itemId: d.item, mode: 'detail' };
      render();
      maybeLoadRemoteDetail(Number(d.day) || 1, d.item);
      break;
    }
    case 'close-sheet': {
      state.sheet = null;
      render();
      break;
    }
    case 'open-swap': {
      state.sheet = { day: Number(d.day) || 1, itemId: d.item, mode: 'swap' };
      render();
      break;
    }
    case 'back-to-detail': {
      if (state.sheet) state.sheet.mode = 'detail';
      render();
      break;
    }
    case 'do-swap': {
      if (!trip || !plan) return;
      const res = planner.swapItem(plan, trip, Number(d.day), d.item, d.place);
      if (res.ok) {
        state.sheet = null;
        persistIfSaved();
        render();
        showToast('장소를 교체하고 비용·동선을 다시 계산했습니다.');
      } else {
        showToast(res.reason || '장소를 교체하지 못했습니다.');
      }
      break;
    }
    case 'toggle-rainy-off': {
      if (!trip || !plan) return;
      planner.applyRainyMode(plan, trip, false);
      persistIfSaved();
      render();
      showToast('원래 일정으로 복구했습니다.');
      break;
    }
    case 'save-trip': {
      saveCurrentTrip();
      render();
      break;
    }
    case 'open-trip': {
      if (loadTripForEdit(d.tripId)) {
        state.view = 'detail';
        render({ scrollTop: true });
      } else {
        render();
      }
      break;
    }
    case 'toggle-checklist': {
      state.ui.checklistOpenId = state.ui.checklistOpenId === d.tripId ? null : d.tripId;
      state.ui.deleteConfirmId = null;
      render();
      break;
    }
    case 'ask-delete-trip': {
      state.ui.deleteConfirmId = d.tripId;
      render();
      break;
    }
    case 'cancel-delete-trip': {
      state.ui.deleteConfirmId = null;
      render();
      break;
    }
    case 'delete-trip': {
      const id = d.tripId;
      const okDel = storage.deleteTrip(id);
      if (state.draftTrip && state.draftTrip.id === id) {
        state.draftTrip = null;
        state.activePlanId = null;
      }
      if (state.ui.checklistOpenId === id) state.ui.checklistOpenId = null;
      state.ui.deleteConfirmId = null;
      refreshTrips();
      render();
      showToast(okDel ? '여행을 삭제했습니다.' : '삭제할 여행을 찾지 못했습니다.');
      break;
    }
    case 'open-share': {
      const t = state.trips.filter(function (x) { return x.id === d.tripId; })[0];
      if (!t) return;
      const p = (t.plans || []).filter(function (x) { return x.id === t.selectedPlanId; })[0] || (t.plans || [])[0];
      if (!p) return;
      planner.recalculatePlan(p, t);
      state.share = { tripId: t.id, text: planner.buildShareText(t, p) };
      render();
      break;
    }
    case 'close-share': {
      state.share = null;
      render();
      break;
    }
    case 'copy-share': {
      if (!state.share) return;
      copyToClipboard(state.share.text).then(function (ok) {
        showToast(ok ? '공유 텍스트를 클립보드에 복사했습니다.' : '클립보드 복사에 실패했습니다. 텍스트를 길게 눌러 복사해 주세요.');
      });
      break;
    }
    case 'native-share': {
      if (!state.share) return;
      if (!canNativeShare()) { showToast('이 브라우저는 Web Share API를 지원하지 않습니다.'); return; }
      navigator.share({ title: '딸깍여행 일정', text: state.share.text }).then(function () {
        showToast('공유 시트를 열었습니다.');
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        showToast('공유를 완료하지 못했습니다.');
      });
      break;
    }
    case 'toggle-check': {
      // change 이벤트처럼 처리되도록 보조 (click으로 들어오는 경우 없음)
      break;
    }
    case 'delete-check': {
      const t = storage.getTrip(d.tripId);
      if (!t) return;
      t.checklist = (t.checklist || []).filter(function (c) { return c.id !== d.checkId; });
      storage.upsertTrip(t);
      refreshTrips();
      if (state.draftTrip && state.draftTrip.id === t.id) {
        state.draftTrip.checklist = JSON.parse(JSON.stringify(t.checklist));
      }
      render();
      showToast('준비물 항목을 삭제했습니다.');
      break;
    }
    default:
      break;
  }
}

function generateTrip() {
  syncCreateInputs();
  const inp = state.input;
  inp.destination = String(inp.destination || '').trim();
  inp.origin = String(inp.origin || '').trim() || '출발지 미정';

  if (!inp.destination) {
    showToast('여행 목적지를 선택하거나 직접 입력해 주세요.');
    return;
  }
  if (!inp.startDate || !inp.endDate) {
    showToast('출발일과 귀가일을 선택해 주세요.');
    return;
  }
  const diff = planner.diffDays(inp.startDate, inp.endDate);
  if (diff < 0) {
    showToast('귀가일은 출발일과 같거나 이후여야 합니다.');
    return;
  }
  if (diff + 1 > planner.MAX_TRIP_DAYS) {
    showToast('여행 기간은 최대 ' + planner.MAX_TRIP_DAYS + '일까지 설정할 수 있습니다.');
    return;
  }
  if (!(Number(inp.budget) > 0)) {
    showToast('총 여행 예산을 입력해 주세요.');
    return;
  }

  // STEP 5: 프록시가 설정되어 있으면 TourAPI 실데이터를 먼저 시도하고,
  // 503(키 미설정)·실패·빈 결과면 기존 샘플/템플릿으로 조용히 폴백합니다.
  if (dp.isProxyConfigured()) {
    const regionKey = dp.resolveRegionKey(inp.destination);
    if (regionKey && dp.isSampleRegion(regionKey)) {
      if (state.generating) return;
      state.generating = true;
      showToast('TourAPI 실데이터를 불러오는 중…');
      dp.fetchRegionPlacesRemote(inp.destination).then(function (res) {
        state.generating = false;
        finishGenerateTrip(res && res.ok && res.places && res.places.length ? 'tourapi' : 'fallback');
      }).catch(function () {
        state.generating = false;
        finishGenerateTrip('fallback');
      });
      return;
    }
  }
  finishGenerateTrip('local');
}

function finishGenerateTrip(source) {
  const inp = state.input;
  state.draftTrip = planner.createTripFromInput(inp);
  state.activePlanId = state.draftTrip.plans[0].id;
  state.activeDay = 1;
  state.mapOpen = false;
  state.focusPlanId = null;
  state.sheet = null;
  state.view = 'plans';
  render({ scrollTop: true });
  if (source === 'tourapi') showToast('TourAPI 실데이터로 3가지 콘셉트 여행을 만들었습니다.');
  else if (source === 'fallback') showToast('TourAPI 응답이 없어 샘플 데이터로 3가지 콘셉트 여행을 만들었습니다.');
  else showToast('3가지 콘셉트 여행을 만들었습니다.');
}

// STEP 5: TourAPI 실데이터 장소의 상세(운영시간·휴무일·입장료 등)를 열 때 지연 로드
function maybeLoadRemoteDetail(dayNumber, itemId) {
  if (!dp.isProxyConfigured()) return;
  const plan = activePlan();
  const trip = state.draftTrip;
  if (!trip || !plan || !plan.days) return;
  const day = plan.days.filter(function (x) { return x.day === dayNumber; })[0];
  if (!day) return;
  const item = day.items.filter(function (x) { return x.id === itemId; })[0];
  if (!item) return;
  const place = dp.getPlace(plan, item.placeId);
  if (!place || place.dataSource !== DATA_SOURCE.TOURAPI || !place.contentId || place.tourDetail || place._detailLoading) return;
  place._detailLoading = true;
  dp.fetchPlaceDetailRemote(place).then(function (res) {
    place._detailLoading = false;
    if (res && res.ok && state.sheet && state.sheet.day === dayNumber && state.sheet.itemId === itemId) render();
  }).catch(function () {
    place._detailLoading = false;
  });
}

// ---------- 변경/입력 이벤트 ----------
function onChange(e) {
  const t = e.target;
  if (!t || !t.getAttribute) return;
  const action = t.getAttribute('data-action');
  const trip = state.draftTrip;
  const plan = activePlan();

  if (action === 'toggle-rainy' && trip && plan) {
    const on = !!t.checked;
    const changed = planner.applyRainyMode(plan, trip, on);
    persistIfSaved();
    render();
    if (on) {
      showToast(changed > 0
        ? '비 오는 날 실내 보기: ' + changed + '곳을 실내 대체 장소로 바꾸고 다시 계산했습니다.'
        : '바꿀 수 있는 야외 일정이 없습니다.');
    } else {
      showToast('원래 일정으로 복구했습니다.');
    }
    return;
  }

  if (action === 'toggle-booked' && trip && plan) {
    const day = plan.days.filter(function (x) { return x.day === Number(t.getAttribute('data-day')); })[0];
    if (!day) return;
    const item = day.items.filter(function (x) { return x.id === t.getAttribute('data-item'); })[0];
    if (!item) return;
    item.booked = !!t.checked;
    planner.recalculatePlan(plan, trip);
    persistIfSaved();
    render();
    showToast(item.booked ? '예약 완료로 표시했습니다.' : '예약 완료를 해제했습니다.');
    return;
  }

  if (action === 'booking-number' && trip && plan) {
    const day = plan.days.filter(function (x) { return x.day === Number(t.getAttribute('data-day')); })[0];
    if (!day) return;
    const item = day.items.filter(function (x) { return x.id === t.getAttribute('data-item'); })[0];
    if (!item) return;
    item.bookingNumber = t.value.trim();
    persistIfSaved();
    render();
    showToast('예약번호를 저장했습니다.');
    return;
  }

  if (action === 'toggle-check') {
    const tId = t.getAttribute('data-trip-id');
    const cid = t.getAttribute('data-check-id');
    const saved = storage.getTrip(tId);
    if (!saved) return;
    saved.checklist = saved.checklist || [];
    for (let i = 0; i < saved.checklist.length; i++) {
      if (saved.checklist[i].id === cid) saved.checklist[i].checked = !!t.checked;
    }
    storage.upsertTrip(saved);
    refreshTrips();
    if (state.draftTrip && state.draftTrip.id === tId) state.draftTrip.checklist = JSON.parse(JSON.stringify(saved.checklist));
    render();
    return;
  }

  // 입력 필드 변경
  if (t.id === 'input-start' || t.id === 'input-end') {
    state.input.startDate = el('input-start') ? el('input-start').value : state.input.startDate;
    state.input.endDate = el('input-end') ? el('input-end').value : state.input.endDate;
    updateNightsPreview();
    return;
  }
  if (t.id === 'input-budget') {
    state.input.budget = Number(t.value) || 0;
    updateBudgetHint();
    return;
  }
  if (t.id === 'input-destination') {
    state.input.destination = t.value;
    updateDestinationUI();
    return;
  }
  if (t.id === 'input-origin') {
    state.input.origin = t.value;
    return;
  }
  if (t.id === 'input-special') {
    state.input.special = t.value;
    return;
  }
}

function onInput(e) {
  const t = e.target;
  if (!t || !t.id) return;
  if (t.id === 'input-budget') {
    state.input.budget = Number(t.value) || 0;
    updateBudgetHint();
  } else if (t.id === 'input-destination') {
    state.input.destination = t.value;
    updateDestinationUI();
  } else if (t.id === 'input-origin') {
    state.input.origin = t.value;
  } else if (t.id === 'input-special') {
    state.input.special = t.value;
  } else if (t.id === 'input-start') {
    state.input.startDate = t.value;
    updateNightsPreview();
  } else if (t.id === 'input-end') {
    state.input.endDate = t.value;
    updateNightsPreview();
  }
}

function onSubmit(e) {
  const form = e.target;
  if (!form || !form.getAttribute) return;
  if (form.getAttribute('data-form') === 'add-check') {
    e.preventDefault();
    const tripId = form.getAttribute('data-trip-id');
    const input = form.querySelector('input[name="checkText"]');
    const text = input ? input.value.trim() : '';
    if (!text) { showToast('준비물 내용을 입력해 주세요.'); return; }
    const saved = storage.getTrip(tripId);
    if (!saved) return;
    saved.checklist = saved.checklist || [];
    saved.checklist.push({ id: 'chk-' + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36), text: text, checked: false, custom: true });
    storage.upsertTrip(saved);
    refreshTrips();
    if (state.draftTrip && state.draftTrip.id === tripId) state.draftTrip.checklist = JSON.parse(JSON.stringify(saved.checklist));
    render();
    showToast('준비물을 추가했습니다.');
  }
}

function onClick(e) {
  // 1) 내비게이션
  const navEl = e.target.closest ? e.target.closest('[data-nav]') : null;
  if (navEl) {
    e.preventDefault();
    navigate(navEl.getAttribute('data-nav'));
    return;
  }
  // 2) 액션
  const actEl = e.target.closest ? e.target.closest('[data-action]') : null;
  if (!actEl) return;
  const action = actEl.getAttribute('data-action');

  // 체크박스·입력은 change/input 이벤트에서 처리
  if (action === 'toggle-rainy' || action === 'toggle-booked' || action === 'booking-number' || action === 'toggle-check') return;
  // 앵커(외부 링크) 클릭은 기본 동작 유지
  if (actEl.tagName === 'A' && actEl.getAttribute('href')) return;

  e.preventDefault();
  const d = {};
  const attrs = actEl.attributes;
  for (let i = 0; i < attrs.length; i++) {
    const name = attrs[i].name;
    if (name.indexOf('data-') === 0) {
      const key = name.slice(5).replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
      d[key] = attrs[i].value;
    }
  }
  handleAction(action, d, actEl, e);
}

function onKeyDown(e) {
  if (e.key === 'Escape') {
    if (state.sheet) { state.sheet = null; render(); }
    else if (state.share) { state.share = null; render(); }
  }
}

function bindEvents() {
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeyDown);
}

// ---------- 클립보드 / Web Share ----------
function canNativeShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-1000px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

// ---------- PWA ----------
function registerServiceWorker() {
  if (!CONFIG.SERVICE_WORKER_ENABLED) return;
  if (!('serviceWorker' in navigator)) return;
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function (err) {
      if (CONFIG.DEBUG) console.warn('[딸깍여행] 서비스 워커 등록 실패:', err);
    });
  });
}

// ---------- 시작 ----------
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
