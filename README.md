# 주까 | 주식을 까보다

주가·기업 실적·수급·뉴스·공시·공개 커뮤니티 자료를 모아 살펴보는 웹 서비스입니다. **한 GitHub 저장소 안에서 클라이언트와 서버를 폴더로 분리**해 관리합니다.

- 기존 웹 서비스: https://jukka-project.vercel.app/
- 클라이언트 코드: [frontend/](frontend/)
- 서버 코드: [backend/](backend/)

## 폴더 구조

```text
jukka_project/
├─ frontend/                 # React·TypeScript·Vite 화면, 이미지, 화면 테스트
├─ backend/
│  ├─ api/                   # API 요청 검증·응답
│  ├─ server/                # 시세·뉴스·공시 수집, AI 분석, 인증·저장소 처리
│  ├─ scripts/               # 서버 검사·DB 권한 검증·데이터 생성
│  └─ supabase/              # DB 스키마·권한 정책·초기 데이터
├─ shared/                   # 클라이언트·서버 공통 종목 목록과 형식
├─ api/                      # Vercel 배포 진입점: backend/api로 연결만 수행
├─ scripts/                  # 통합 실행·빌드·배포 경로 검사
├─ archive/spring-backend/   # 과거 별도 Spring Boot 예제, 현재 배포에 사용하지 않음
├─ package.json             # npm workspaces와 통합 명령
└─ vercel.json               # 같은 도메인의 웹 화면과 API 배포 설정
```

실제 서버 코드는 backend에 있습니다. 루트 api의 파일은 해당 서버 함수를 연결하는 짧은 진입점이며, 분석·데이터 처리 코드를 중복 보관하지 않습니다. frontend에서는 서버 코드를 import하지 않고 /api 주소로 요청합니다.

## 설치와 실행

Node 22.12 이상에서 **저장소 루트**를 기준으로 실행합니다.

```powershell
npm ci
npm run dev
```

클라이언트는 http://127.0.0.1:5173, 로컬 API 서버는 http://127.0.0.1:3001 입니다. 클라이언트의 /api 요청은 개발 프록시로 서버에 전달됩니다. 각각 실행하려면 npm run dev:client, npm run dev:server를 별도 터미널에서 실행합니다.

브라우저용 설정은 frontend/.env.example을 frontend/.env.local로, 서버 설정은 backend/.env.example을 backend/.env로 복사해 입력합니다. 실제 비밀 값은 Git에 포함하지 않습니다. 기존 개발 설정을 유지하기 위해 로컬 서버는 backend 설정 이후 기존 frontend/.env.local도 누락된 값의 대체값으로 읽습니다. 기존 파일을 옮기거나 삭제할 필요는 없습니다.

Google 로그인은 Supabase 프로젝트 URL·공개 publishable 키와 Google 공급자 설정이 필요합니다. 서버 AI·Redis·메일 키는 backend 환경에만 설정합니다. 브라우저에서 사용하는 localhost와 127.0.0.1은 Supabase 로그인 Redirect URLs에 각각 등록해야 합니다. APP_ORIGIN은 브라우저에서 여는 실제 클라이언트 주소입니다.

## 검증

```powershell
npm test
npm run build
npm run test:rls
npm run check:deploy
```

npm test는 화면과 서버 테스트를 각각 실행합니다. build는 서버 구문·모듈 import 검사 후 화면을 빌드합니다. test:rls는 로컬 PostgreSQL WASM에서 DB 권한 정책을 확인하며 운영 DB를 변경하지 않습니다. check:deploy는 Vercel 진입점과 실제 backend 함수가 연결되는지 확인합니다.

이 작업 환경에서 Vite 개발 서버의 의존성 사전 번들링에 파일 접근 권한 오류가 발생하면, 서버를 실행한 상태에서 다음 빌드 미리보기로 화면과 API 연결을 확인할 수 있습니다.

```powershell
npm run build
npm run preview --workspace frontend -- --port 5173
```

## Vercel 배포 설정 변경 — 다음 푸시 전 적용

기존 Vercel 프로젝트는 Root Directory가 frontend였습니다. 서버를 저장소 루트의 backend로 분리했으므로 **기존 Vercel 프로젝트 Settings의 Root Directory에서 frontend를 지우고 저장소 루트로 변경**해야 합니다. 새 Vercel 프로젝트나 새 도메인을 만들 필요는 없습니다.

| 설정 | 값 |
| --- | --- |
| Root Directory | 비워 두기 — 저장소 루트 |
| Framework | Vite |
| Install Command | npm ci |
| Build Command | npm run build |
| Output Directory | frontend/dist |

위 설정은 루트 vercel.json과 일치해야 합니다. Vercel 환경 변수는 같은 프로젝트에 유지합니다. 로그인 리디렉션과 APP_ORIGIN도 같은 기존 서비스 주소를 계속 사용할 수 있습니다. /api, 개인정보 안내 페이지, 주간 작업 경로는 유지했습니다.

잘못된 frontend 기준으로 배포하면 서버 API가 빠질 수 있어, 해당 방식의 Vercel 빌드는 명시적인 오류로 중단하도록 보호했습니다. 구조 변경은 로컬에서 준비한 상태이며 새 구조로 운영 배포가 성공했다는 의미는 아닙니다.

공식 참고: [Vercel 모노레포 설정](https://vercel.com/docs/monorepos/monorepo-faq), [Vercel 빌드 설정](https://vercel.com/docs/builds/configure-a-build).

## 과제 제출 링크

이 구조 변경을 main에 커밋·푸시한 뒤 같은 저장소의 아래 폴더 링크로 구분할 수 있습니다.

- 클라이언트: https://github.com/yunsol-kor/jukka_project/tree/main/frontend
- 서버: https://github.com/yunsol-kor/jukka_project/tree/main/backend

저장소를 별도로 두 개 만드는 구조가 아닙니다. 별도 디렉터리에 만들었던 jukka-client, jukka-server는 이 저장소의 실행·배포에 사용하지 않습니다.

## 서비스 안내

/terms, /privacy, /sources에서 이용약관·개인정보처리방침·데이터 출처를 볼 수 있습니다. 문의 주소는 frontend/src/serviceInfo.ts에서 관리합니다. 개인정보처리방침은 실제 Supabase·Vercel 처리 위치, 국외 이전 내역, 로그·백업 보유기간 등 운영 설정 확인이 필요한 기존 초안 상태입니다.

시세·뉴스·공시·AI·메일 연결 정보는 [backend/README.md](backend/README.md)를, 과거 검증 기록은 docs/history를 참고하세요. 주간 이메일은 필수 설정과 발신 도메인 검증 후 명시적으로 구독한 사용자에게만 발송하도록 구성되어 있습니다.
