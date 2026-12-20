// ============================================================
// config.example.js — 설정 템플릿
// 이 파일을 config.js 로 복사한 뒤 값을 채우세요. (config.js 와 내용은 동일합니다)
//
// ⚠️ 브라우저에 노출되는 파일입니다. 비밀 키(Secret)를 여기에 넣지 마세요.
//    - TourAPI / 기상청 / LLM API 키 → 서버리스 프록시(Vercel Functions) 환경변수에만 저장
//    - 카카오맵 JavaScript 키 → 도메인 제한이 걸린 공개용 키만 (사이트 도메인 등록 필수)
//    - Supabase → anon(공개) 키만, RLS 정책 필수
// ============================================================

export const CONFIG = {
  KAKAO_JS_KEY: '',
  KAKAO_MAP_ENABLED: false,

  API_PROXY_BASE_URL: '',

  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  APP_NAME: '딸깍여행',
  APP_VERSION: '2.0.0-phase1',
  SERVICE_WORKER_ENABLED: true,
  DEBUG: false
};

export default CONFIG;
