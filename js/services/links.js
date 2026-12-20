// ============================================================
// 딸깍여행 V2.0 — 외부 연동 링크 생성기
// ------------------------------------------------------------
// 모든 링크는 실제로 열리는 공개 검색/지도 주소입니다.
//   - 네이버 지도 검색 / 카카오맵 검색 / 길찾기 / 리뷰 검색 / 예약처 검색
//   - 좌표가 없는 템플릿 슬롯은 이름 검색으로 대체합니다.
// ============================================================

import { REGIONS } from '../data/sampleData.js';

export function cleanPlaceName(place) {
  if (!place) return '';
  return String(place.name || '').replace(/\s*\(샘플\)\s*/g, '').trim();
}

export function getRegionName(place) {
  if (!place) return '';
  const r = REGIONS[place.region];
  return r ? r.name : '';
}

export function getSearchQuery(place) {
  if (place && place.dataSource === 'placeholder' && place.searchQuery) return place.searchQuery;
  const name = cleanPlaceName(place);
  const region = getRegionName(place);
  return region ? name + ' ' + region : name;
}

export function naverSearchUrl(query) {
  return 'https://search.naver.com/search.naver?query=' + encodeURIComponent(query);
}

export function naverMapSearchUrl(place) {
  return 'https://map.naver.com/p/search/' + encodeURIComponent(getSearchQuery(place));
}

export function kakaoMapSearchUrl(place) {
  return 'https://map.kakao.com/?q=' + encodeURIComponent(getSearchQuery(place));
}

// 길찾기: 출발·도착 좌표가 모두 있으면 카카오맵 길찾기 링크, 없으면 구글 지도 길찾기
export function directionsUrl(place, prevPlace) {
  const hasDest = place && typeof place.lat === 'number' && typeof place.lng === 'number';
  if (!hasDest) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(getSearchQuery(place));
  }
  const hasOrigin = prevPlace && typeof prevPlace.lat === 'number' && typeof prevPlace.lng === 'number';
  if (hasOrigin) {
    const from = encodeURIComponent(cleanPlaceName(prevPlace)) + ',' + prevPlace.lat + ',' + prevPlace.lng;
    const to = encodeURIComponent(cleanPlaceName(place)) + ',' + place.lat + ',' + place.lng;
    return 'https://map.kakao.com/link/from/' + from + '/to/' + to;
  }
  return 'https://www.google.com/maps/dir/?api=1&destination=' + place.lat + ',' + place.lng;
}

export function reviewSearchUrl(place) {
  return naverSearchUrl(getSearchQuery(place) + ' 리뷰');
}

export function bookingSearchUrl(place) {
  const q = getSearchQuery(place);
  if (place.category === '숙소') {
    return naverSearchUrl(q + ' 예약 야놀자 여기어때');
  }
  if (place.category === '체험') {
    return naverSearchUrl(q + ' 예약 네이버 예약');
  }
  return naverSearchUrl(q + ' 예약');
}

export function getPlaceLinks(place, prevPlace) {
  const q = getSearchQuery(place);
  return [
    { key: 'naver', label: '네이버 지도', sub: '검색으로 위치 확인', url: naverMapSearchUrl(place) },
    { key: 'kakao', label: '카카오맵', sub: '검색으로 위치 확인', url: kakaoMapSearchUrl(place) },
    { key: 'route', label: '길찾기', sub: prevPlace ? cleanPlaceName(prevPlace) + ' 에서 출발' : '지도에서 길찾기', url: directionsUrl(place, prevPlace) },
    { key: 'review', label: '리뷰 검색', sub: '네이버 검색', url: reviewSearchUrl(place) },
    { key: 'booking', label: '예약처 검색', sub: place.bookingRequired ? '예약 가능 채널 찾기' : '예약 필요 여부 확인', url: bookingSearchUrl(place) }
  ];
}
