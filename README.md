# 주까 | 주식을 까보다

주식 초보자가 재무정보와 기업 분석을 쉽게 읽을 수 있도록 만든 웹사이트 초안입니다. 제품 요구사항은 [PRD](PRD.md)에 정리했습니다.

## 구현 범위

- 종목명·코드 검색과 5개 예시 기업 상세 화면
- 연간·분기 재무 그래프, 데이터 표, 용어 설명
- 긍정·주의 요인과 분석 근거를 확인하는 예시 AI 분석
- 브라우저에 저장되는 관심 종목, 투자 사전, 관련 뉴스 검색 링크
- 반응형 화면, 키보드 검색·탭 이동, 모달 초점 관리
- Spring Boot 공개 종목 API, 회원가입·로그인과 JWT 발급·검증
- 사용자별 관심 종목 API와 접근 권한 검사

**시세·재무·뉴스 콘텐츠·AI 설명은 고정 예시 데이터입니다.** 실제 공시·시세·뉴스·LLM API는 연결하지 않았습니다. 프런트엔드는 독립적인 데모로 실행되며 백엔드 회원 인증·관심 종목 API와의 화면 연동은 후속 작업입니다. AWS 배포는 진행하지 않았습니다.

## 기술 구성

| 영역 | 구성 |
| --- | --- |
| 화면 | React 19, TypeScript, Vite |
| 서버 | Java 21, Spring Boot 3.5 |
| 인증 | Spring Security, JWT (HS256, 15분 유효) |
| DB | 운영 PostgreSQL, 로컬 데모·테스트 H2 |
| 배포 대상 | AWS |
| 테스트 | Vitest, Testing Library, JUnit, Spring MockMvc |

## 프런트엔드 실행

Node.js 22.12 이상과 npm을 준비한 뒤 실행합니다.

```sh
cd frontend
npm ci
npm run dev
```

기본 주소: http://127.0.0.1:5173

```sh
npm test
npm run build
npm run preview
```

백엔드 `/api` 요청은 개발 서버에서 `http://localhost:8080`으로 프록시됩니다. 현재 화면은 로컬 fixture를 사용하므로 서버 없이도 둘러볼 수 있습니다.

## 백엔드 실행

Java 21과 Maven 3.9 이상을 준비합니다. `JWT_SECRET`은 UTF-8 기준 최소 32바이트의 충분히 무작위인 값으로 설정해야 합니다. 저장소에 실제 키를 커밋하지 마세요.

PowerShell 예시:

```powershell
$jwtBytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($jwtBytes)
$env:JWT_SECRET = [Convert]::ToBase64String($jwtBytes)
$rng.Dispose()
cd backend
mvn spring-boot:run
```

기본 `demo` 프로필은 메모리 H2를 사용합니다. 서버 종료 시 회원·관심 종목이 초기화됩니다.

```sh
cd backend
mvn test
mvn package
```

테스트에서는 테스트 전용 JWT 키를 별도로 사용합니다.

### API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/health` | 실행 상태와 데모 데이터 모드 |
| GET | `/api/stocks?q=삼성` | 종목 검색 |
| GET | `/api/stocks/005930` | 종목 상세, 예시 데이터 여부·기준기간 |
| POST | `/api/auth/register` | 이메일·비밀번호로 가입, 액세스 토큰 발급 |
| POST | `/api/auth/login` | 로그인, 액세스 토큰 발급 |
| GET | `/api/me/watchlist` | 인증 사용자의 관심 종목 코드 목록 |
| PUT | `/api/me/watchlist/{code}` | 관심 종목 추가 |
| DELETE | `/api/me/watchlist/{code}` | 관심 종목 삭제 |

인증 요청 본문은 `email`, `password` 필드를 사용합니다. 비밀번호는 8~64자이며 BCrypt 해시로 저장합니다. 보호된 경로에는 `Authorization: Bearer <accessToken>` 헤더가 필요합니다. 현재 리프레시 토큰·서버 측 로그아웃·비밀번호 복구는 구현하지 않았습니다.

### PostgreSQL 및 운영 전환

`SPRING_PROFILES_ACTIVE=prod`와 다음 환경변수가 필요합니다.

- `DATABASE_URL`: PostgreSQL JDBC URL
- `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`
- `CORS_ORIGIN`: 배포 프런트엔드의 정확한 HTTPS origin

운영 프로필은 `ddl-auto=validate`입니다. 운영용 스키마 마이그레이션은 아직 제공하지 않으므로 배포 전에 작성·적용해야 합니다. API 요청 제한, 인증 남용 방지, HTTPS, 비밀 관리, DB 백업 및 실제 데이터 검증도 운영 전 작업입니다.

## Red → Green → Refactor

- Red: 빈 화면을 대상으로 핵심 과업 8개가 실패하는 것을 확인했습니다. Spring 테스트도 애플리케이션 구현 전 실패를 확인했습니다.
- Green: 화면 과업 8개와 API·권한 테스트 6개가 통과했습니다.
- 구조 정리: 검색·재무 차트·모달을 공통 컴포넌트로 분리하고 데이터 fixture와 화면을 구분했습니다.

테스트 범위는 검색·빈 결과·관심 종목 지속성·기간 전환·용어·근거·모달 초점 복원, 공개 API·404·인증 필요·사용자별 데이터 격리·잘못된 토큰 거부입니다. 실제 PostgreSQL, 외부 금융 API, LLM과 AWS 배포는 검증 범위에 포함되지 않습니다.

## 폴더 구조

```text
frontend/
  src/components/   검색, 차트, 모달
  src/test/         사용자 과업 테스트
  src/data.ts       데모 fixture와 용어
backend/
  src/main/java/    REST API, 인증, 저장소
  src/main/resources/  프로필 설정과 예시 데이터
  src/test/java/    API·권한 테스트
PRD.md
```

로컬 런타임·의존성·빌드 결과·비밀 환경파일은 `.gitignore`로 제외합니다. 화면의 외부 링크는 관련 뉴스 검색이나 공시 서비스 홈이며 검증된 개별 공시 근거 링크가 아닙니다.
