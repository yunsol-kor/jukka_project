> 이 문서는 구조 변경 전의 설정·검증 기록입니다. 현재 폴더와 실행 방법은 저장소 루트 README.md 및 backend/README.md를 먼저 참고하세요.

# 주까 | 주식을 까보다

React·Vite 종목 화면와 Vercel Functions를 함께 실행합니다. 기본 화면은 기업 설명, 거래소 일봉, 공시 재무 차트와 관심종목을 제공하며 뉴스 & 인사이트에서 뉴스·해외 주식·주간 리포트를 선택할 수 있습니다.

## 실행과 배포

Node 22.12 이상에서 다음 명령을 실행합니다.

```sh
cd frontend
npm ci
npm run dev
```

Vercel의 Root Directory는 `frontend`, Build Command는 `npm run build`, Output Directory는 `dist`입니다. 개발 서버에서도 같은 API 핸들러를 실행합니다. Google 로그인 테스트 시 브라우저에서 여는 주소를 APP_ORIGIN과 일치시키세요. UI 테스트는 `npm test`로 실행합니다.

## 외부 서비스 연결

### 서비스 안내 페이지

모든 화면 하단에서 `/terms`(이용약관), `/privacy`(개인정보처리방침), `/sources`(데이터 출처)를 열 수 있습니다. 문의 주소 등 공통 표시는 `frontend/src/serviceInfo.ts`에서 관리합니다. Vercel에는 세 주소의 SPA rewrite가 포함됩니다.

개인정보처리방침은 현재 구현을 바탕으로 작성한 초안입니다. 공개 전 실제 Supabase·Vercel의 처리 위치, 국외 이전의 상세 항목과 접속기록·백업 보유기간, 개인정보 문의 담당 정보를 실제 운영 설정·계약과 대조해 확정해야 합니다. 선택형 이메일 발송을 활성화하면 Redis·메일 제공업체의 처리 내역과 보유기간도 함께 반영합니다.

`frontend/.env.example`을 로컬에서는 `.env.local`로 복사하고, 배포 환경에서는 기존 Vercel 프로젝트에 해당 변수를 설정합니다. `VITE_SUPABASE_URL`과 `VITE_SUPABASE_PUBLISHABLE_KEY`는 브라우저에서 사용합니다. 다른 키는 서버에서 읽습니다.

| 기능 | 설정과 동작 |
| --- | --- |
| Google 계정 | Supabase 환경 변수를 설정하고 아래 Google 로그인 설정을 완료하면 로그인, 세션 복원, 로그아웃을 사용할 수 있습니다. |
| 국내 뉴스·AI | NAVER_CLIENT_ID와 NAVER_CLIENT_SECRET은 네이버 검색 API의 뉴스 제목·발췌를 가져옵니다. Google 로그인, Redis, OPENAI_API_KEY를 연결하면 출처 번호가 있는 분석을 생성합니다. 모델은 OPENAI_MODEL로 설정할 수 있습니다. |
| 국내 공시 | DART_API_KEY로 OpenDART의 분기·반기·연간 연결 재무제표를 조회합니다. 자료가 있는 기업은 별도 공시 실적 표와 원문 링크가 열립니다. AI 기업 분석은 여기 표시된 공시 수치를 기간과 함께 사용합니다. |
| 국내 종목 검색·시세 | TWELVE_DATA_KEY에 한국 거래소 일봉 조회 권한이 있는 Twelve Data 키를 설정합니다. 검색은 종목 코드와 공급자가 제공하는 종목명을 지원하며, 기본 종목은 한글 이름으로도 검색됩니다. 일봉과 종가에는 데이터 기준일을 표시합니다. |
| 미국 주식 | SEC_USER_AGENT에 서비스 이름과 연락 가능한 이메일을 지정하면 애플·마이크로소프트 공시를, TWELVE_DATA_KEY를 지정하면 기준일이 있는 달러 시세를 조회합니다. |
| 주간 이메일 | Google 로그인, Redis, 네이버 뉴스, OpenAI에 더해 RESEND_API_KEY, 검증된 발신 주소 REPORT_FROM, CRON_SECRET을 설정합니다. 구독을 선택한 계정에 월요일 오전 9시(한국 시간) Vercel Cron이 분석·출처를 전송합니다. 재실행 시 같은 날의 리포트와 발송 기록을 재사용합니다. |

시세·뉴스·실적은 출처가 확인된 자료를 사용합니다. 공급자 설정이 없거나 조회에 실패하면 해당 카드에 조회 상태와 원문 링크를 표시합니다. 기본 종목 5개의 2026년 3분기 실적은 각 기업의 공식 자료에서도 확인할 수 있습니다. 관심종목은 방문자와 Google 계정별로 이 브라우저에 저장됩니다.

### Supabase Google 로그인

1. `frontend/.env.local` 또는 Vercel에 프로젝트 URL과 `sb_publishable_` 키를 각각 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`로 설정합니다. `APP_ORIGIN`에는 브라우저에서 사용할 주소를 끝 슬래시 없이 설정합니다.
2. Google Cloud의 웹 OAuth 클라이언트에 앱 주소를 승인된 JavaScript 원본으로 추가합니다. 승인된 리디렉션 URI에는 Supabase Google 공급자 화면에 표시된 콜백 URL(`https://<project-ref>.supabase.co/auth/v1/callback`)을 추가합니다.
3. Supabase Authentication에서 Google 공급자를 활성화하고 Google 클라이언트 ID와 비밀 키를 등록합니다. URL Configuration의 Site URL은 배포 앱 주소로 설정합니다. Redirect URLs에는 개발 주소 `http://localhost:5173/`와 필요한 배포 주소를 등록합니다.
4. 개발 서버를 재시작하거나 앱을 다시 배포한 뒤, 설정한 주소에서 `Google 계정으로 계속하기`를 선택합니다. [Supabase Google 설정 문서](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

Supabase 환경 변수 두 값이 비어 있는 기존 배포에서는 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`으로 직접 로그인할 수 있습니다. 이때 Google Cloud에 등록할 콜백은 `APP_ORIGIN/api/account?action=callback`입니다.

## 공공데이터포털 국내 시세 연결

`frontend/.env.local`의 `DATA_GO_KR_SERVICE_KEY`에 [공공데이터포털 일반 인증키](https://www.data.go.kr/data/15094808/openapi.do)를 입력하고 개발 서버를 다시 시작합니다. 로컬 주소에 바인딩된 개발 서버(http://localhost:5173)에서 종목명·코드 검색과 국내 일봉·종가 조회에 사용합니다. 정적 HTML 미리보기에서는 전체 종목 API를 호출할 수 없습니다. 운영에서는 사용자에게 공개할 수 있는 시세 공급자를 별도로 설정합니다.

차트와 검색 결과에는 금융위원회·공공데이터포털 출처 및 [공공누리 제4유형](https://www.kogl.or.kr/info/licenseType4.do)을 표시합니다. 한국거래소 원천 시세는 다음 영업일 갱신 자료입니다. 공개 배포 시에는 데이터 제공 페이지에 기재된 제3자 제공 조건을 확인하세요.

## 별도 Spring Boot API 실행


Spring은 Java 21과 Maven 3.9 이상을 사용합니다. `JWT_SECRET`은 UTF-8 최소 32바이트의 무작위 값이 필요합니다. `.env.example`은 변수 목록일 뿐이며 Spring이 이 파일을 자동으로 읽지 않으므로 실행 셸/호스팅 환경에 설정해야 합니다.

PowerShell 예시(로컬 셸에서만 키 생성):

```powershell
$jwtBytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($jwtBytes)
$env:JWT_SECRET = [Convert]::ToBase64String($jwtBytes)
$rng.Dispose()
cd backend
mvn spring-boot:run
```

기본 주소는 http://localhost:8080 이며 H2 데모 데이터는 서버 종료 시 초기화됩니다.

| 메서드 | API | 역할 |
| --- | --- | --- |
| GET | `/api/health` | 실행 상태·예시 데이터 모드 |
| GET | `/api/stocks?q=삼성`, `/api/stocks/005930` | 공개 종목 검색·상세 |
| POST | `/api/auth/register`, `/api/auth/login` | `email`, `password`로 가입·로그인, JWT 발급 |
| GET | `/api/me/watchlist` | 로그인 사용자의 관심종목 |
| PUT / DELETE | `/api/me/watchlist/{code}` | 관심종목 추가·삭제 |

보호 API에는 `Authorization: Bearer <accessToken>`이 필요합니다. 비밀번호는 8~64자이고 BCrypt로 저장합니다. 자체 JWT 유효기간은 15분이며 리프레시 토큰·비밀번호 복구는 구현하지 않았습니다.

운영 Spring 서버에는 `SPRING_PROFILES_ACTIVE=prod`, PostgreSQL JDBC `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `JWT_SECRET`, 배포 프런트엔드의 정확한 HTTPS origin인 `CORS_ORIGIN`이 필요합니다. 별도 Java 호스팅, Spring용 DB 스키마 준비, HTTPS와 운영 비밀 관리가 필요합니다. AWS 배포는 이번에 수행하지 않았습니다.
