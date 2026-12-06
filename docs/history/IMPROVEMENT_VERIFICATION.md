> 이 문서는 구조 변경 전의 설정·검증 기록입니다. 현재 폴더와 실행 방법은 저장소 루트 README.md 및 backend/README.md를 먼저 참고하세요.

# main 기능 및 UI 개선 검증

기존 main(ae619b4)을 기준으로 수정했습니다. 초록색 브랜드, 배너 문구, 기업 상세 배치와 기존 기능을 유지했습니다. 이 변경은 로컬 작업 트리에 있으며 커밋·푸시·배포하지 않았습니다.

## 변경과 확인한 원인

- 인증: 명시적 세션 복원과 복원 실패·시간 초과 안내를 추가했습니다. 잘못된 환경변수가 앱 전체를 중단하지 않으며 공개 publishable/anon 키만 허용합니다. 기존 관심종목 연결은 로컬 저장에 머물러 있어 로그인 사용자는 Supabase watchlist의 user_id 기준 조회·추가·삭제를 사용하도록 연결했습니다. 계정 전환 중 이전 응답도 무시합니다. 배포 로그인 장애의 최종 원인은 실제 사용자 인증 완료 없이는 확정하지 않았습니다.
- 공시: 기업별 고정 재무자료가 API 결과를 덮어쓰던 코드를 제거했습니다. OpenDART의 공식 기업 고유번호 ZIP을 조회해 전체 종목을 지원하고, 실제 계정 데이터와 공시 목록의 기업·사업연도·보고서 종류·보고기간·접수번호가 일치한 자료만 연결합니다. 제출 연도와 사업연도를 별도 표시합니다. 매칭되지 않으면 공시 원문을 만들어 표시하지 않습니다.
- 투자정보: 공통 애널리스트 게이지·목표주가 비교·출처 및 빈 상태, 동일한 매출 구성 막대·범례·툴팁을 사용합니다. 음수 조정항목을 그대로 표시하며 비중을 정규화하거나 임의의 매출액을 만들지 않습니다. 수급 차트를 먼저 배치하고 요약을 하단 얇은 구분선 영역으로 옮겨 기존 좌우 그리드의 공백을 줄였습니다.
- 추천: 프롬프트·응답 스키마·서버 분류에 공통 기준을 적용했습니다. 뉴스·공시의 긍정 근거와 실제 주가가 있으면 관심 후보, 긍정/위험 혼재 또는 근거 부족은 관망, 확인된 위험만 있으면 주의 필요입니다. 커뮤니티 단독 근거는 관망입니다. 근거 번호 검증과 분류 설명·도움말을 추가했습니다.
- 마켓: KOSPI/KOSDAQ 패널에만 미세한 포인터 기울기와 복귀 효과를 적용했습니다. 실제 숫자 변경에만 숫자 전환, 실제 차트 경로 변경에만 짧은 전환을 적용합니다. 터치와 prefers-reduced-motion을 지원합니다. 메뉴는 시장 뉴스 / AI 분석으로 통일했습니다.

## 검증

- 전체 Vitest 227개 통과(실패 0개). 인증 복원/실패, 계정 변경, 재무 원문 검증, 추천 분류, 공통 컴포넌트의 결측 데이터와 터치 툴팁, 동작 줄이기 및 기존 로그인/관심종목/차트 회귀 테스트를 포함합니다.
- tsc -b 및 Vite 프로덕션 빌드 성공. 기존 대형 청크 경고는 남아 있습니다.
- 로컬 PostgreSQL RLS 검증 통과: 익명 접근 제한, 사용자 A/B 읽기·추가·삭제 격리, 위조 소유자 거부, 업데이트 거부. 실제 호스팅 DB에 두 계정으로 수행한 검증은 아닙니다.
- 수정된 로컬 서버에서 삼성전자(005930), SK하이닉스(000660), 삼성물산(028260), 자료가 부족한 기업(069540)의 투자정보·매출 구성·재무실적 12개 응답 모두 HTTP 200. 매출 구성 항목 수는 각각 5/1/5/4개이며 마지막 기업의 컨센서스는 null입니다. 재무실적은 모두 네이버 대체 출처였습니다.
- 배포 Supabase 설정 조회에서 Google 제공자 활성화, OAuth 요청의 Google 인증 주소 이동(302) 및 Supabase callback 주소를 확인했습니다. 사용자 Google 인증 완료, 세션 유지, 배포 DB 관심종목 쓰기는 실제 계정으로 검증하지 못했습니다.
- Windows 화면 제어 도구의 helper 경로 오류 및 최소화된 Chrome 창 접근 오류로 데스크톱·모바일 실화면 검증을 완료하지 못했습니다. jsdom의 터치 이벤트·컴포넌트 테스트가 실제 화면 검증을 대체하지는 않습니다.
- DART_API_KEY가 로컬에 없어 OpenDART 실제 인증 조회와 실제 원문 대조는 미검증입니다. 검증 로직은 별도 테스트 자료로 확인했습니다. 이메일 실제 발송도 이 작업에서 검증하지 않았습니다.

## 필요한 설정

Vercel 프로젝트 Settings → Environment Variables:

- VITE_SUPABASE_URL: https://sivmxhcohwvjhtcqmdpa.supabase.co
- VITE_SUPABASE_PUBLISHABLE_KEY: 해당 프로젝트의 공개 publishable 키. 기존 anon 공개 키는 VITE_SUPABASE_ANON_KEY로 대체 가능합니다. 빌드에 반영되므로 변경 후 재배포해야 합니다.
- DART_API_KEY: OpenDART 발급 키. 서버 전용이며 VITE_ 접두사를 붙이지 않습니다.

Supabase Dashboard → Authentication → URL Configuration:

- Site URL: https://jukka-project.vercel.app
- Redirect URLs: https://jukka-project.vercel.app/
- 로컬 개발 시 사용하는 주소를 각각 추가: http://localhost:5173/ 또는 http://127.0.0.1:5173/ (다른 포트로 실행하면 그 정확한 주소도 추가).
- Authentication → Sign In / Providers → Google에서 제공자와 Google Client ID/Secret 확인.

Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client:

- Authorized JavaScript origins: https://jukka-project.vercel.app
- Authorized redirect URIs: https://sivmxhcohwvjhtcqmdpa.supabase.co/auth/v1/callback
- 앱이 테스트 모드라면 로그인 계정의 테스트 사용자 등록도 확인합니다.

RLS는 유지합니다. Supabase watchlist 테이블과 기존 마이그레이션이 배포 DB에 적용돼 있어야 합니다. 서비스 역할 키나 Google Client Secret을 프런트엔드에 넣지 않습니다.

기존 주간 이메일은 서버 환경변수 RESEND_API_KEY, REPORT_FROM(인증된 발신 주소), CRON_SECRET, WEEKLY_UNSUBSCRIBE_SECRET, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN과 APP_ORIGIN=https://jukka-project.vercel.app 및 기존 스케줄러 설정이 필요합니다. 실제 발송은 미검증입니다.

## 주요 변경 파일

- 인증: src/account.tsx, src/lib/authConfig.ts, src/lib/supabase.ts, src/useAccountWatchlist.tsx, src/App.tsx, src/main.tsx, server/services.js
- 공시: server/dartMetadata.js, server/financials.js, api/market.js, src/companyFilings.ts, src/components/AnalysisSources.tsx
- 공통 UI: src/components/AnalystConsensus.tsx, RevenueComposition.tsx, CompanyIntelligence.tsx, FlowSummary.tsx, src/request-refinements.css
- 추천/마켓: shared/recommendationPolicy.js 및 선언 파일, server/geminiAnalysis.js, server/newsAnalysis.js, src/components/ClassificationHelp.tsx, MarketPicks.tsx, MarketMotion.tsx, HomeMarketHero.tsx, MarketNews.tsx
- 회귀 테스트: server/financials.test.js, server/recommendationPolicy.test.js, src/test/AuthConfig.test.ts, AccountWatchlist.test.tsx, RefinementStates.test.tsx 및 관련 기존 테스트.
