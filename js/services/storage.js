// ============================================================
// 딸깍여행 V2.0 — 로컬 저장소 (localStorage)
// ------------------------------------------------------------
// Phase 1: 여행·예약 상태·준비물·체크 상태를 브라우저 localStorage에 영구 저장합니다.
// Phase 2: Supabase 연동 시 이 모듈을 그대로 두고 서버 동기화를 추가합니다.
//   (테이블 스키마는 docs/03-database-schema.md 참고)
// ============================================================

export const STORAGE_KEY = 'ddalkak_travel_v2_state';
export const STORAGE_VERSION = 2;

function emptyState() {
  return { version: STORAGE_VERSION, trips: [], lastOpenedId: null };
}

export function isStorageAvailable() {
  try {
    const k = '__ddalkak_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch (e) {
    return false;
  }
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.trips)) return emptyState();
    return {
      version: STORAGE_VERSION,
      trips: parsed.trips,
      lastOpenedId: parsed.lastOpenedId || null
    };
  } catch (e) {
    return emptyState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function listTrips() {
  const s = loadState();
  const list = s.trips.slice();
  list.sort(function (a, b) {
    const ta = a.updatedAt || a.createdAt || '';
    const tb = b.updatedAt || b.createdAt || '';
    if (ta < tb) return 1;
    if (ta > tb) return -1;
    return 0;
  });
  return list;
}

export function getTrip(id) {
  if (!id) return null;
  const s = loadState();
  for (let i = 0; i < s.trips.length; i++) {
    if (s.trips[i].id === id) return s.trips[i];
  }
  return null;
}

export function hasTrip(id) {
  return !!getTrip(id);
}

export function upsertTrip(trip) {
  const s = loadState();
  const now = new Date().toISOString();
  const copy = JSON.parse(JSON.stringify(trip));
  copy.updatedAt = now;
  copy.savedAt = now;
  let found = false;
  for (let i = 0; i < s.trips.length; i++) {
    if (s.trips[i].id === copy.id) {
      s.trips[i] = copy;
      found = true;
      break;
    }
  }
  if (!found) s.trips.unshift(copy);
  s.lastOpenedId = copy.id;
  const ok = saveState(s);
  return { ok: ok, trip: copy };
}

export function deleteTrip(id) {
  const s = loadState();
  const before = s.trips.length;
  s.trips = s.trips.filter(function (t) { return t.id !== id; });
  if (s.lastOpenedId === id) s.lastOpenedId = null;
  saveState(s);
  return s.trips.length < before;
}

export function setLastOpened(id) {
  const s = loadState();
  s.lastOpenedId = id || null;
  saveState(s);
}

// 저장된 여행 불러오기 전 무결성 보정 (계산 필드는 다시 계산)
export function cloneTrip(trip) {
  return JSON.parse(JSON.stringify(trip));
}
