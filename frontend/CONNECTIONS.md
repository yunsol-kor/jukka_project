# 시세 및 분석 연결
- 앱 현재가는 1초마다 공유 구독으로 확인합니다. 기본 네이버 응답은 약 7초이며 분봉은 60초 조회합니다.
- 한국투자증권 체결 연결은 Node 22 이상 상시 서버에서 server/kis-stream.mjs를 실행합니다. KIS_APP_KEY, KIS_APP_SECRET, STREAM_TOKEN이 필요합니다.
- 앱 서버에 STOCK_STREAM_URL(별도 서버의 /quote HTTPS 주소), STREAM_TOKEN을 설정합니다. Vercel에도 같은 서버 환경변수를 설정합니다. 별도 서버는 역방향 프록시로 HTTPS를 제공해야 합니다.
- 현재 bridge는 종목별 연결을 사용합니다. 계정별 구독 한도를 확인한 뒤 소규모로 사용해야 합니다.
- 시장 뉴스와 시장 AI 분석은 공식 RSS 기사 목록을 사용하며 네이버 API 키가 필요하지 않습니다.
- 시장·기업 뉴스 AI 분석은 GEMINI_API_KEY, 선택 GEMINI_MODEL을 사용합니다. 서버 환경변수로만 설정합니다.
- AI 분석 및 뉴스 이력은 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 설정 시 Redis에도 저장합니다. 미설정 시 프로세스 메모리만 사용하므로 재시작하면 뉴스 이력이 사라집니다.
- supabase/migrations/202612010001_domestic_catalog.sql은 호스팅 DB에도 적용해야 신규 종목 FK를 저장할 수 있습니다.

- 종목 시나리오는 최근 7/14/30일 중 실제 확보한 기사와 최대 12개 종목의 5·20거래일 흐름을 사용합니다. 요청 기간 전체의 기사 보유를 보장하지 않으며 실제 날짜와 수집 일수를 화면에 표시합니다.
