# 주까 | 주식 좀 까보자

기존 React·TypeScript·Vite 기업 화면을 유지합니다. 시세·재무·기업 요약과 **다섯 리서치 기능의 자료는 모두 학습용 예시**이며 실시간 금융 API, 공시 수집, 크롤링, LLM 호출은 없습니다. 화면에도 예시 자료임을 표시합니다.

## 저장소 확인 결과와 두 실행 경로

| 경로 | 화면·데이터 | 인증·관심종목 | 배포 |
| --- | --- | --- | --- |
| A. React–Supabase (이번 추가) | 기존 React 화면, 리서치는 Supabase PostgreSQL | Supabase Auth, DB 관심종목 + RLS | frontend를 Vercel에 배포. Spring 서버 불필요 |
| B. 기존 데모 + Spring Boot API | React 로컬 fixture 데모, 별도 Spring 종목 API | 데모 화면은 localStorage, Spring API는 자체 회원/JWT/관심종목 | 프런트엔드와 Java 서버를 각각 실행·호스팅 |

기존 프런트엔드는 Spring API를 호출하지 않았습니다. Vite의 `/api → http://localhost:8080` 개발 프록시만 있었습니다. **B는 React와 Spring의 로그인·관심종목이 연결된 경로가 아닙니다.** 이번 작업에서도 이 API 연동을 새로 구현하거나 기존 Spring 코드를 삭제하지 않았습니다. Supabase와 Spring은 회원, 토큰, 관심종목 저장소를 공유하지 않습니다.

Spring Boot 3.5 / Java 21은 종목 검색·상세, 회원가입·BCrypt 로그인·HS256 JWT, 보호된 사용자별 관심종목 API를 제공합니다. 기본 demo 프로필은 메모리 H2와 `create-drop`, prod는 PostgreSQL과 `ddl-auto=validate`입니다. 기존 Spring 운영 스키마 마이그레이션과 AWS 배포 설정은 없습니다. 아래 Supabase 마이그레이션은 Spring JPA 스키마를 대신하지 않습니다. Vercel의 Vite 정적 배포는 이 Java 서버를 실행하지 않습니다.

## A. React–Supabase 실행

Node.js 22.12 이상(배포는 22.x), npm을 준비합니다.

```sh
cd frontend
npm ci
```

`frontend/.env.example`을 `frontend/.env.local`로 복사하고 본인 프로젝트의 다음 두 값을 **로컬 파일에만** 입력합니다.

- `VITE_SUPABASE_URL`: Supabase 프로젝트 URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: `sb_publishable_`로 시작하는 publishable key

브라우저 설정은 이 두 값만 사용합니다. `service_role`, `sb_secret_`, DB 접속 비밀번호, Spring JWT 비밀키는 Vite/Vercel 프런트엔드 환경 변수에 넣지 않습니다. publishable key는 공개 클라이언트용이며, 실제 접근 권한은 RLS가 통제합니다. `.env.example`에는 변수 이름과 빈 값만 있습니다. 실제 `.env*` 파일은 Git에서 제외합니다.

두 값이 모두 비어 있으면 기존 로컬 데모(B)가 실행됩니다. 한 값만 있거나 publishable key 형식이 아니면 설정 오류를 냅니다. 연결 모드에서 DB 요청에 실패하면 오류와 재시도를 표시하며 로컬 리서치 자료로 대체하지 않습니다. 로컬 관심종목은 Supabase에 자동 이전하지 않습니다.

### Supabase 프로젝트 준비 — 계정 연결 필요

1. Supabase에 로그인해 프로젝트를 생성하거나 사용할 프로젝트를 선택합니다. Connect / API Keys에서 프로젝트 URL과 publishable key를 확인합니다.
2. **새 프로젝트 또는 전용 개발 DB**의 SQL Editor에서 `supabase/migrations/202611300001_research_and_watchlist.sql`을 한 번 실행한 후 `supabase/seed.sql`을 실행합니다. seed는 다시 실행해도 중복되지 않습니다. 기존 업무 DB와 Spring DB에 임의 적용하지 마세요.
3. Authentication에서 Email/Password 로그인을 활성화합니다. 이메일 확인을 사용하는 경우 메일 인증을 완료해야 로그인됩니다. 서비스용 메일 발송은 본인 SMTP도 설정합니다.
4. Authentication → URL Configuration의 Site URL을 실제 Vercel 운영 origin으로 지정합니다. Redirect URLs에는 로컬 `http://127.0.0.1:5173`와 실제 사용할 배포 origin을 등록합니다. Preview에서 인증 메일을 사용할 때도 해당 origin을 허용합니다. 가입 확인 메일은 가입을 시작한 origin으로 돌아옵니다.
5. 앞의 두 공개 환경 변수를 설정한 후 실행합니다. Vite 환경 변수 변경 후 개발 서버를 재시작합니다.

```sh
npm run dev
```

주소: http://127.0.0.1:5173 . 방문자는 리서치를 읽을 수 있고, 관심종목 추가 시 로그인 폼이 열립니다. 이메일/비밀번호 가입, 로그인, 세션 복원, 로그아웃을 지원합니다. 비밀번호 초기화와 소셜 로그인 UI는 이번 범위에 포함하지 않습니다.

CLI를 이미 사용하는 경우 저장소 루트에서 다음 순서로 원격 적용할 수도 있습니다. `db push`는 migration을 적용하고 seed는 별도 실행합니다.

```sh
supabase login
supabase link --project-ref <본인-project-ref>
supabase db push
```

이후 SQL Editor에서 `supabase/seed.sql`을 실행합니다. 로컬 Supabase CLI + Docker를 사용하는 경우 `supabase start`, `supabase db reset`으로 migration과 seed를 적용할 수 있습니다. `db reset`은 로컬 DB를 초기화합니다. 원격 연결용 CLI 로그인 토큰·DB 암호는 브라우저 환경 변수와 별개입니다.

### 데이터와 접근 권한

| 기능 | PostgreSQL 테이블 |
| --- | --- |
| 찌라시 원본 찾기 | `research_cases` |
| 공시 변경점 | `disclosure_reports` |
| 종목 역검색 | `business_profiles`, `research_queries` |
| 관심종목 공통 노출 | `exposure_factors` + `business_profiles` |
| 실적 예상 비교 | `earnings_events` |

기존 예시의 구조를 보존하기 위해 자료 본문은 JSONB, 식별자와 종목 참조는 PK/FK로 저장합니다. `stock_catalog`는 기존 8개 종목의 참조 목록입니다. 기업 기본 설명·시세·차트는 기존 로컬 예시를 유지합니다. 다섯 리서치 기능은 DB에서 읽은 자료를 기존 화면·검색·비교 계산에 전달합니다.

모든 공개 자료 테이블은 RLS를 켜고 `anon`/`authenticated`에 SELECT만 허용합니다. 브라우저는 자료를 수정할 수 없습니다. 자료 편집은 관리자 SQL/migration 경로를 사용합니다.

`watchlist`는 `(user_id, stock_code)` 복합 PK, `auth.users` FK와 탈퇴 시 cascade 삭제를 사용합니다. 로그인 사용자에게만 SELECT/INSERT/DELETE를 부여하고 각각 `auth.uid() = user_id`를 검사합니다. UPDATE 권한·정책은 없으므로 소유자 변경을 허용하지 않습니다. UI의 사용자 필터와 별도로 DB가 격리합니다. 로그아웃·계정 전환 시 기존 화면 상태를 비우고, 이전 계정의 늦은 응답을 버립니다.

seed를 기존 fixture에서 다시 생성하려면 `frontend`에서 `npm run seed:generate`를 실행합니다. 자동 생성된 seed는 공개 예시 자료만 담고 회원·비밀번호·키는 포함하지 않습니다.

### Vercel 배포 — 계정/Git 연결 필요

1. 이 저장소를 본인 Git 제공자에 push하고, Vercel에 로그인해 Add New → Project에서 해당 저장소를 Import합니다. 필요한 저장소 접근 권한을 연결합니다.
2. **Root Directory: `frontend`**, **Framework Preset: `Vite`**로 지정합니다.
3. Install Command `npm ci`, Build Command `npm run build`, Output Directory `dist`, Node.js `22.x`를 사용합니다. `frontend/vercel.json`에도 framework/build/output을 명시했습니다.
4. Vercel Project → Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`를 설정합니다. Production/Preview/Development 중 사용할 환경에 각각 적용합니다. 실제 비밀키를 Git이나 `vercel.json`에 넣지 않습니다.
5. Deploy 후 Supabase의 Site URL/Redirect URLs에 배포 주소를 반영합니다. 환경 변수를 바꾸면 **재배포**합니다. Vite는 빌드 시 값을 번들에 삽입합니다.
6. 배포 화면의 예시 표시, 비로그인 리서치 읽기, 이메일 인증/로그인, 계정별 관심종목 추가·삭제를 확인합니다. 이 경로에는 `/api` 프록시나 Spring 환경 변수가 필요하지 않습니다.

참고: [Vercel의 Vite 배포](https://vercel.com/docs/frameworks/frontend/vite), [Supabase React Auth](https://supabase.com/docs/guides/auth/quickstarts/react), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## B. 기존 로컬 데모와 Spring Boot 실행

React 데모는 `frontend/.env.local`에서 두 Supabase 변수를 모두 제거한 뒤 `npm run dev`로 실행합니다. 기존 검색·차트·리서치·localStorage 관심종목 흐름이 유지됩니다.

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

## 빌드·테스트·검증

```sh
cd frontend
npm test
npm run build
npm run test:rls
```

`npm test`는 기존 21개 사용자 과업 테스트와 Supabase 화면 테스트를 실행합니다. Supabase 화면 테스트는 로그인 진입, 계정 전환/로그아웃, 이전 사용자 응답 지연, DB 실패 표시를 검증합니다.

`npm run test:rls`는 PGlite의 **실제 PostgreSQL WASM 엔진**에 수정하지 않은 migration과 seed를 적용합니다. 플랫폼이 제공하는 `auth.users`, 역할, JWT 기반 `auth.uid()`만 테스트 환경에서 모사합니다. 방문자 공개 자료 읽기·수정 거부, 비로그인 관심종목 거부, A/B 각각 추가·조회·삭제, 다른 소유자 ID 주입 거부, 소유자 변경 거부, seed 재실행을 검증합니다. Supabase 서버에 로그인하는 테스트와는 구분됩니다.

```sh
cd backend
mvn test
mvn package
```

Spring 테스트는 자체 테스트용 JWT 비밀을 사용하며 기존 MockMvc 인증·사용자 격리를 검증합니다.

### 실제 Supabase 두 계정으로 재검증 — 프로젝트 연결과 테스트 계정 필요

프로젝트에 migration/seed를 적용한 후, 이메일 인증을 마친 **별도 테스트 계정 두 개**를 만듭니다. 두 계정의 관심종목에 DEMO01/DEMO02가 없는 상태를 사용합니다. `frontend`에서 다음 환경 변수들을 셸에 설정하고 `npm run test:rls:hosted`를 실행합니다.

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- `RLS_USER_A_EMAIL`, `RLS_USER_A_PASSWORD`
- `RLS_USER_B_EMAIL`, `RLS_USER_B_PASSWORD`

이 스크립트는 Supabase Auth로 실제 로그인하고 Data API/RLS를 통해 A/B 조회·삭제 격리, 소유자 ID 주입 거부, UPDATE 거부와 방문자 접근을 검사합니다. 자신이 추가한 테스트 행만 정리합니다. 테스트 암호를 `VITE_` 변수나 Git 파일에 넣지 마세요. 실행 종료 후 셸의 테스트 자격 증명을 제거하세요.

현재 작업에서는 원격 Supabase 프로젝트 URL/key·테스트 계정과 Vercel 계정 연결을 제공받지 않았으므로 **원격 Auth/Data API 검증과 실제 배포는 수행하지 않았습니다.** 로컬 SQL RLS 검증이 원격 프로젝트 설정 완료를 뜻하지는 않습니다.

## 주요 파일

- `frontend/src/App.tsx`: 기존 화면과 로컬 데모
- `frontend/src/SupabaseApp.tsx`: 연결 모드의 인증·관심종목 상태
- `frontend/src/lib/`: Supabase 공개 클라이언트와 데이터 접근
- `frontend/src/researchContext.tsx`: 기존 리서치 화면에 DB 자료 전달
- `supabase/migrations/`, `supabase/seed.sql`: 별도 PostgreSQL 스키마·예시 자료·RLS
- `frontend/scripts/`: seed 생성, 로컬/원격 RLS 검증
- `backend/`: 기존 Spring 코드·설정·테스트 (보존)
- [PRD](PRD.md): 제품 요구사항
