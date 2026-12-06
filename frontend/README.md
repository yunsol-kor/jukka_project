# 주까 클라이언트

React·TypeScript·Vite 화면입니다. 기업 상세, 차트, 수급·매출 구성, 뉴스·분석 결과, 관심종목, Google 로그인 UI와 모바일 화면을 담당합니다.

| 경로 | 역할 |
| --- | --- |
| src/ | 화면·컴포넌트·상태 관리·Supabase 클라이언트 |
| src/test/ | 화면 및 사용자 동작 테스트 |
| public/ | 브랜드 로고·링크 공유 이미지 |
| scripts/ | 공유 이미지 생성 |
| vite.config.ts | 클라이언트 개발 서버·테스트·API 프록시 |

서버 API와 분석 로직은 ../backend에 있습니다. 화면과 서버는 ../shared의 종목 목록과 공통 형식을 사용합니다.

저장소 루트에서 실행합니다.

```powershell
npm ci
npm run dev
# 화면만 따로 실행할 때
npm run dev:client
# 화면 테스트
npm test --workspace frontend
```

화면은 http://127.0.0.1:5173 이며 /api는 기본 http://127.0.0.1:3001 서버로 전달됩니다. Google 로그인용 공개 키는 .env.local에 설정합니다. AI·Redis·메일 비밀 키를 VITE_ 변수에 넣지 마세요.

빌드 및 배포는 저장소 루트를 기준으로 합니다. Vercel Root Directory도 저장소 루트로 설정해야 서버 진입점과 화면이 함께 배포됩니다. 자세한 설정은 ../README.md를 참고하세요.
