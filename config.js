// ============================================================
// 딸깍여행 (DDALKAK TRAVEL) V2.0 — 클라이언트 설정
// ============================================================
// ⚠️ 이 파일은 브라우저에 그대로 전달됩니다. 비밀 키(Secret)를 여기에 넣지 마세요.
//    - TourAPI / 기상청 / LLM API 키는 Phase 2의 서버리스 프록시(Vercel Functions)
//      환경변수에만 두고, 브라우저는 API_PROXY_BASE_URL로 프록시만 호출합니다.
//    - 카카오맵 JavaScript 키는 "도메인 제한"이 걸린 공개용 키 전용입니다.
//      developers.kakao.com > 내 애플리케이션 > JavaScript 키 에서 발급하고
//      [플랫폼 > Web > 사이트 도메인]에 아래 도메인을 등록한 뒤에만 입력하세요.
//      예) http://localhost:8080 , https://<user>.github.io/<repo>
//      키가 비어 있으면 SVG 상대좌표 동선 미리보기로 동작합니다.
//    - Supabase 는 anon(공개) 키만 사용하며, 테이블 RLS 정책이 필수입니다.
//
// 값은 모두 빈 문자열(미연동)이 기본값입니다. 자세한 절차는 docs/04-api-and-cost.md 참고.
// ============================================================

export const CONFIG = {
  // ---------- 지금 바로 켤 수 있는 클라이언트 설정 ----------
  KAKAO_JS_KEY: '9fc16e0d6e43bd41d23718f0319e45b7', // 카카오맵 JavaScript 키 (UMap 1.7과 공용 · https://kimyubin1351-del.github.io 도메인 등록됨)
  KAKAO_MAP_ENABLED: true,     // true + KAKAO_JS_KEY 입력 시 실제 카카오 지도 어댑터 사용

  // ---------- Phase 2: 서버리스 프록시 (Vercel Functions 등) ----------
  API_PROXY_BASE_URL: '',      // 예: 'https://ddalkak-travel.vercel.app/api'

  // ---------- 선택: Supabase (공개용 anon 키만) ----------
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  // ---------- 앱 표시 ----------
  APP_NAME: '딸깍여행',
  APP_VERSION: '2.0.0-r3',
  SERVICE_WORKER_ENABLED: true,
  DEBUG: false
};

export default CONFIG;
