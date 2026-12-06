# 주까 서버

현재 웹 서비스의 Node.js 서버 코드입니다. Vercel Functions로 배포하거나 로컬 HTTP 서버로 실행합니다. React 화면 코드는 ../frontend에 있습니다.

| 경로 | 역할 |
| --- | --- |
| api/ | 요청 검증·HTTP 응답 |
| server/ | 주가·뉴스·공시 조회, 지표 변환, AI 분석, 인증·저장소 연결 |
| server/*.test.js | API·데이터 처리 테스트 |
| scripts/ | 모듈 검사, DB 권한 검증, seed·종목 목록 생성 |
| supabase/ | 스키마·권한 정책·DB seed |
| docs/ | 이전 연결 설정 참고 기록 |

api와 server는 하나의 서버에서 역할을 구분한 폴더입니다. 예를 들어 /api/stocks 요청을 api/stocks.js가 받아 server/naverStocks.js 등의 데이터 조회 함수를 실행하고 결과를 반환합니다. ../api의 배포 진입점도 같은 함수를 직접 연결합니다.

## 실행과 환경 변수

저장소 루트에서 npm ci 후 npm run dev:server를 실행합니다. 기본 주소는 http://127.0.0.1:3001 이며 /api/health로 상태를 확인할 수 있습니다. npm run dev는 클라이언트와 서버를 함께 실행합니다.

.env.example을 .env로 복사해 서버 설정을 입력하세요. 로컬에서 backend/.env.local, backend/.env, 기존 frontend/.env.local 순으로 설정을 읽고, 이미 존재하는 프로세스 환경 변수는 유지합니다. 기존 비밀 설정은 이동·커밋하지 않았습니다. Vercel에서는 기존 프로젝트의 환경 변수 설정을 사용합니다.

| 기능 | 주요 설정 |
| --- | --- |
| Supabase 사용자 확인 | VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY |
| 기존 직접 Google OAuth 대체 경로 | APP_ORIGIN, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET |
| 뉴스 검색 | NAVER_CLIENT_ID, NAVER_CLIENT_SECRET |
| 공시 재무 | DART_API_KEY |
| AI 분석 | GEMINI_API_KEY 및 선택 모델 설정, 일부 기존 경로는 OPENAI_API_KEY |
| 캐시·구독 저장 | UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN |
| 주간 이메일 | RESEND_API_KEY, REPORT_FROM, CRON_SECRET, WEEKLY_UNSUBSCRIBE_SECRET 및 관련 뉴스·AI·Redis 설정 |
| 선택형 시세 공급자 | TWELVE_DATA_KEY, 로컬 전용 DATA_GO_KR_SERVICE_KEY |

서버에서 VITE_SUPABASE_* 이름은 기존 인증과 호환하기 위해 유지했으며 Node 환경 변수로 읽습니다. 서비스 역할 키·AI 키는 브라우저에 전달하지 않습니다. 설정이 없는 외부 기능은 미제공·오류 상태를 표시할 수 있습니다.

## API

| 경로 | 기능 |
| --- | --- |
| GET /api/health | 상태 확인 |
| GET /api/stocks | 검색·시세·차트·지수·순위·투자 지표·매출 구성 |
| GET 또는 POST /api/market | topic에 따른 뉴스·공시·재무·AI 분석 |
| /api/account | 로그인 설정 상태와 기존 OAuth 경로 |
| /api/subscription | 주간 리포트 구독 |
| /api/weekly | 인증된 예약 발송 작업 |
| GET /api/overseas | 지원 해외 종목의 공시·시세 |

## 검증과 데이터

저장소 루트에서 실행합니다.

```powershell
npm test --workspace backend
npm run build --workspace backend
npm run test:rls
npm run check:deploy
```

로컬 RLS 검증은 PostgreSQL WASM만 사용합니다. hosted RLS 검증은 확인된 별도 테스트 계정과 환경 설정이 필요하므로 자동으로 실행하지 않습니다. 종목 목록 갱신은 npm run catalog:refresh --workspace backend로 ../shared/domestic.json과 DB 종목 마이그레이션을 함께 갱신합니다. seed 생성은 루트 npm run seed:generate를 사용합니다.

배포는 저장소 루트 vercel.json을 사용합니다. Vercel Root Directory를 frontend에서 저장소 루트로 바꿔야 합니다. 기존 Spring Boot 예제는 ../archive/spring-backend에 보관하며 현재 서버 실행·배포에는 포함하지 않습니다.
