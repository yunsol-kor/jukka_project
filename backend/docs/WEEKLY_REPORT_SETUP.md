> 이 문서는 구조 변경 전의 설정·검증 기록입니다. 현재 폴더와 실행 방법은 저장소 루트 README.md 및 backend/README.md를 먼저 참고하세요.

# 주간 리포트 설정과 운영

Vercel 프로젝트 Settings → Environment Variables에 다음 변수를 설정하고 재배포합니다. 로컬은 frontend/.env.local을 사용합니다. 비밀 키는 VITE_ 접두사를 붙이지 않습니다.

- APP_ORIGIN: 서비스 원본 주소 (예: https://jukka-project.vercel.app, 끝 슬래시 제외)
- VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: 기존 Supabase 로그인 설정
- UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN: 기존 비공개 서버 저장소
- RESEND_API_KEY: 이메일 발송 키
- REPORT_FROM: Resend에서 인증한 도메인의 발신 주소
- WEEKLY_UNSUBSCRIBE_SECRET: 32자 이상 무작위 비밀 값 (기존 SESSION_SECRET으로 대체 가능)
- CRON_SECRET: Vercel Cron 요청 검증 값
- NAVER_CLIENT_ID, NAVER_CLIENT_SECRET: 뉴스 조회
- OPENAI_API_KEY: 기존 AI 뉴스 요약

frontend/vercel.json의 0 0 * * 1은 매주 월요일 00:00 UTC = 한국 09:00입니다. 해당 프로젝트의 Cron 활성화 및 실행 이력을 확인합니다.

구독은 인증된 사용자 요청으로만 생성합니다. 수신 이메일과 저장 키는 서버가 인증에서 얻습니다. Redis는 브라우저에 직접 노출되지 않으며 /api/subscription은 사용자 자신의 설정만 읽고 변경합니다. 이메일의 서명된 해지 URL은 GET에서 확인 화면을 열고 POST에서 해지합니다. 직접 신청하지 않은 계정은 구독되지 않습니다.

기존 관심종목은 계정별 로컬 저장소에서 서버로 동기화됩니다. 관심종목이 없으면 기존 주요 기업 3곳의 주간 소식을 제공합니다. 주간 변화는 7일 전 마지막 종가와 최근 종가를 비교합니다. 뉴스·시세·AI 조회 실패 시 미확인을 명시합니다.

주차·사용자별 잠금, 영구 발송 완료 기록, 고정된 본문과 Resend Idempotency-Key로 재실행 중복을 방지합니다. 실패한 동일 주차는 같은 인증 Cron 요청으로 재시도합니다. 첫 발송 시도 23시간 이후 전달 여부가 불명확하면 자동 재발송을 중단하고 review로 반환합니다. Resend의 24시간 멱등성 보존 기간을 넘겨 중복 발송하지 않기 위한 조치입니다. 운영자는 Resend 전달 기록을 확인한 후 조치해야 합니다. 실패·review 카운트와 Cron 응답을 모니터링하세요. 리포트 준비 전 실패는 다음 실행에서 다시 시도할 수 있습니다.

실제 Resend 수신, 인증 발신 도메인, 배포된 Cron 실행은 운영 환경에서 별도 확인해야 합니다. 외부 서비스 키 없이 테스트는 모의 응답으로 실행합니다.

Resend 멱등성 보존 기간: https://resend.com/changelog/idempotency-keys

기업별 주차 자료를 캐시하고 작업 시간을 제한해 관심종목이 많은 경우에도 다음 재시도에서 준비를 이어갑니다. 발송 완료 전에는 Cron 결과의 failed/skipped를 확인해 동일 주차에 재시도해야 합니다.
