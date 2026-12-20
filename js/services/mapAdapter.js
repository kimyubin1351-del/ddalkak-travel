// ============================================================
// 딸깍여행 V2.0 — 지도 어댑터 (STEP 6: 카카오맵 실지도)
// ------------------------------------------------------------
// config.js 의 KAKAO_JS_KEY + KAKAO_MAP_ENABLED=true 이면
// 카카오맵 JS SDK(autoload=false → kakao.maps.load)를 동적으로 로드해
// 실제 배경지도 위에 번호 마커(숙소는 '숙' 마커)·경로선을 그립니다.
// 설정이 없거나 SDK 로드가 실패하면 호출부(app.js)가 SVG 미리보기로 폴백합니다.
// ※ JS 키는 developers.kakao.com > 플랫폼 > Web > 사이트 도메인 등록 필수.
// ============================================================

import { CONFIG } from '../../config.js';

let loadingPromise = null;

export function isKakaoMapReady() {
  return !!(CONFIG.KAKAO_JS_KEY && String(CONFIG.KAKAO_JS_KEY).trim() && CONFIG.KAKAO_MAP_ENABLED);
}

function isSdkLoaded() {
  return !!(window.kakao && window.kakao.maps && typeof window.kakao.maps.Map === 'function');
}

// SDK 스크립트 로드 → kakao.maps.load(callback) 완료까지 기다립니다.
// 실패(스크립트 오류 · 시간 초과 · 해석 실패)는 캐시된 거부 프로미스로 전달되어
// 같은 세션에서 매 렌더마다 중복 요청하지 않습니다. (새로고침 시 재시도)
export function loadKakaoSdk() {
  if (!isKakaoMapReady()) {
    return Promise.reject(new Error('카카오맵 설정이 없습니다 (config.js).'));
  }
  if (isSdkLoaded()) return Promise.resolve(window.kakao);
  if (loadingPromise) return loadingPromise;

  loadingPromise = new Promise(function (resolve, reject) {
    let settled = false;
    let timer = null;

    function finish(err) {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (err) {
        reject(err);
        return;
      }
      if (isSdkLoaded()) resolve(window.kakao);
      else reject(new Error('카카오맵 SDK를 해석하지 못했습니다.'));
    }

    function initSdk() {
      if (!window.kakao || !window.kakao.maps || typeof window.kakao.maps.load !== 'function') {
        finish(new Error('카카오맵 SDK 객체를 찾지 못했습니다.'));
        return;
      }
      try {
        window.kakao.maps.load(function () { finish(); });
      } catch (e) {
        finish(new Error('카카오맵 SDK 초기화 중 오류: ' + (e && e.message ? e.message : e)));
      }
    }

    // 응답이 없을 때(도메인 불일치·키 오류 등으로 콜백이 오지 않는 경우) 폴백으로 넘어가도록 시간 제한
    timer = setTimeout(function () {
      finish(new Error('카카오맵 SDK 로드 시간 초과 — 사이트 도메인 등록을 확인하세요.'));
    }, 10000);

    // 이미 스크립트가 로드되어 kakao.maps.load 만 기다리는 상태라면 바로 초기화
    if (window.kakao && window.kakao.maps && typeof window.kakao.maps.load === 'function') {
      initSdk();
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://dapi.kakao.com/v2/maps/sdk.js?appkey=' + encodeURIComponent(CONFIG.KAKAO_JS_KEY.trim()) + '&autoload=false';
    script.onload = initSdk;
    script.onerror = function () {
      finish(new Error('카카오맵 SDK 스크립트 로드 실패 — 사이트 도메인 등록을 확인하세요.'));
    };
    document.head.appendChild(script);
  });
  return loadingPromise;
}

// points: [{ name, lat, lng, isStay }]
// 반환: Promise<{ total, numbered, stays, polyline: boolean }>
export function renderKakaoMap(container, points) {
  if (!container) return Promise.reject(new Error('지도 컨테이너를 찾지 못했습니다.'));
  if (!points || !points.length) return Promise.reject(new Error('표시할 좌표가 없습니다.'));

  return loadKakaoSdk().then(function (kakao) {
    // 비동기 로드 중 화면이 다시 그려져 컨테이너가 교체됐다면 그리지 않습니다.
    if (typeof container.isConnected === 'boolean' && !container.isConnected) {
      return { total: 0, numbered: 0, stays: 0, polyline: false, skipped: true };
    }
    const maps = kakao.maps;
    const first = points[0];
    const map = new maps.Map(container, {
      center: new maps.LatLng(first.lat, first.lng),
      level: 6
    });
    const bounds = new maps.LatLngBounds();
    const path = [];
    const pinRecords = [];
    let numbered = 0;
    let stays = 0;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p || typeof p.lat !== 'number' || typeof p.lng !== 'number') continue;
      const pos = new maps.LatLng(p.lat, p.lng);
      bounds.extend(pos);
      path.push(pos);

      // SVG 미리보기와 같은 규칙: 숙소는 번호 대신 '숙' 마커, 나머지는 방문 순서 번호
      const pin = document.createElement('div');
      pin.className = 'kakao-pin' + (p.isStay ? ' kakao-pin-stay' : '');
      if (p.isStay) {
        stays++;
        pin.textContent = '숙';
        pin.setAttribute('data-order', 'stay');
      } else {
        numbered++;
        pin.textContent = String(numbered);
        pin.setAttribute('data-order', String(numbered));
      }
      pin.title = p.name || '';
      if (p.name) pin.setAttribute('aria-label', pin.textContent + ' ' + p.name);

      new maps.CustomOverlay({
        position: pos,
        content: pin,
        xAnchor: 0.5,
        yAnchor: 0.5,
        zIndex: 3,
        map: map
      });
      pinRecords.push({ el: pin, pos: pos });
    }

    let hasPolyline = false;
    let polyline = null;
    if (path.length > 1) {
      hasPolyline = true;
      polyline = new maps.Polyline({
        path: path,
        strokeWeight: 4,
        strokeColor: '#C5A059',
        strokeOpacity: 0.9,
        strokeStyle: 'shortdash',
        map: map
      });
    }

    // 같은 좌표에 가까워 겹치는 마커(예: 성산 일출 요가 클래스·성산 해녀의 밥상·숙소)는
    // SVG 미리보기처럼 화면 픽셀 기준으로 살짝 흩어 번호가 서로 가리지 않게 합니다.
    function scatterPins() {
      const projection = map.getProjection && map.getProjection();
      if (!projection || typeof projection.containerPointFromCoords !== 'function') return;
      const W = container.clientWidth || 0;
      const H = container.clientHeight || 0;
      if (!W || !H) return;
      const placed = [];
      for (let i = 0; i < pinRecords.length; i++) {
        const rec = pinRecords[i];
        const cp = projection.containerPointFromCoords(rec.pos);
        let x = cp.x;
        let y = cp.y;
        for (let attempt = 0; attempt < 14; attempt++) {
          let clash = false;
          for (let j = 0; j < placed.length; j++) {
            const dx = x - placed[j].x;
            const dy = y - placed[j].y;
            if (dx * dx + dy * dy < 26 * 26) { clash = true; break; }
          }
          if (!clash) break;
          const ang = (attempt + 1) * (Math.PI / 3) + i * 0.9;
          const rad = 18 + Math.floor(attempt / 6) * 8;
          x = Math.max(14, Math.min(W - 14, cp.x + Math.cos(ang) * rad));
          y = Math.max(14, Math.min(H - 14, cp.y + Math.sin(ang) * rad));
        }
        placed.push({ x: x, y: y });
        const dx = x - cp.x;
        const dy = y - cp.y;
        rec.el.style.transform = (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)
          ? 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'
          : '';
      }
    }

    // 컨테이너가 display:none → 표시로 바뀐 직후일 수 있으므로
    // 크기를 다시 읽게 한 뒤 bounds를 맞춥니다. (레이아웃 안정 후 한 번 더 보정)
    function fit() {
      if (typeof container.isConnected === 'boolean' && !container.isConnected) return;
      map.relayout();
      if (path.length > 1) map.setBounds(bounds);
      else if (path.length === 1) map.setCenter(path[0]);
      scatterPins();
    }
    fit();
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(fit);
    }

    container.setAttribute('data-kakao-rendered', 'true');
    container.__ddalkakKakao = { map: map, bounds: bounds, path: path, pins: numbered, stays: stays, polyline: polyline };
    return { total: path.length, numbered: numbered, stays: stays, polyline: hasPolyline };
  });
}
