// ============================================================
// 딸깍여행 V2.0 — 지도 어댑터
// ------------------------------------------------------------
// Phase 1: config.js 의 KAKAO_JS_KEY 가 비어 있으면 이 모듈은 사용되지 않고,
//          components.js 의 SVG 상대좌표 동선 미리보기가 그려집니다.
// 설정 시: KAKAO_JS_KEY(도메인 제한 JS 키) + KAKAO_MAP_ENABLED=true →
//          카카오맵 JS SDK를 동적으로 로드해 실제 지도에 핀·동선을 그립니다.
//          ※ JS 키는 developers.kakao.com > 플랫폼 > Web > 사이트 도메인 등록 필수.
// ============================================================

import { CONFIG } from '../../config.js';

let loadingPromise = null;

export function isKakaoMapReady() {
  return !!(CONFIG.KAKAO_JS_KEY && String(CONFIG.KAKAO_JS_KEY).trim() && CONFIG.KAKAO_MAP_ENABLED);
}

export function loadKakaoSdk() {
  if (!isKakaoMapReady()) {
    return Promise.reject(new Error('카카오맵 설정이 없습니다 (config.js).'));
  }
  if (window.kakao && window.kakao.maps) return Promise.resolve(window.kakao);
  if (loadingPromise) return loadingPromise;

  loadingPromise = new Promise(function (resolve, reject) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://dapi.kakao.com/v2/maps/sdk.js?appkey=' + encodeURIComponent(CONFIG.KAKAO_JS_KEY.trim()) + '&autoload=false';
    script.onload = function () {
      if (window.kakao && window.kakao.maps && typeof window.kakao.maps.load === 'function') {
        window.kakao.maps.load(function () { resolve(window.kakao); });
      } else {
        loadingPromise = null;
        reject(new Error('카카오맵 SDK를 해석하지 못했습니다.'));
      }
    };
    script.onerror = function () {
      loadingPromise = null;
      reject(new Error('카카오맵 SDK 스크립트 로드 실패 — 사이트 도메인 등록을 확인하세요.'));
    };
    document.head.appendChild(script);
  });
  return loadingPromise;
}

// points: [{ name, lat, lng }]
export function renderKakaoMap(container, points) {
  return loadKakaoSdk().then(function (kakao) {
    const maps = kakao.maps;
    const first = points[0];
    const map = new maps.Map(container, {
      center: new maps.LatLng(first.lat, first.lng),
      level: 7
    });
    const bounds = new maps.LatLngBounds();
    const path = [];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const pos = new maps.LatLng(p.lat, p.lng);
      bounds.extend(pos);
      path.push(pos);

      new maps.Marker({ position: pos, map: map, title: p.name });

      const label = document.createElement('div');
      label.className = 'kakao-pin-label';
      label.textContent = p.name;
      new maps.CustomOverlay({ position: pos, content: label, yAnchor: 1.6, map: map });
    }

    if (path.length > 1) {
      new maps.Polyline({
        path: path,
        strokeWeight: 4,
        strokeColor: '#C5A059',
        strokeOpacity: 0.9,
        strokeStyle: 'shortdash',
        map: map
      });
    }
    if (path.length > 1) map.setBounds(bounds);
    return true;
  });
}
