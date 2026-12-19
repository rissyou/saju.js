# 사주 만세력 + AI 풀이

## 파일 구성
| 파일 | 역할 |
|---|---|
| `index.html` | 화면 (입력, 명식, 오행, 대운, 기본 풀이, AI 풀이) |
| `saju.js` | 사주 계산 엔진 (절기, 진태양시, 대운). 브라우저와 서버가 함께 씀 |
| `prompt.js` | AI 풀이 프롬프트. 브라우저와 서버가 함께 씀 |
| `api/reading.mjs` | Vercel 서버 함수. 출생 정보를 받아 서버에서 다시 계산하고 Claude 풀이를 스트리밍으로 보냄 |
| `vercel.json`, `package.json` | 배포 설정 |
| `server.mjs` | 로컬 테스트용 서버 (`npm run dev`). 배포에는 쓰이지 않음 |
| `favicon.svg` | 탭 아이콘 |

## 내 컴퓨터에서 실행하기
1. `.env.example`을 `.env`로 복사하고 `ANTHROPIC_API_KEY`에 키를 넣습니다.
2. 이 폴더에서 `npm install` 후 `npm run dev` → http://localhost:3000
   (키가 없어도 만세력 계산은 되고, AI 풀이만 오류가 납니다.)

## 내 사이트로 배포하기 (Vercel)
1. **Claude API 키 만들기:** https://platform.claude.com 에 가입하고(claude.ai 계정과 별개) Billing에서 크레딧을 충전한 뒤 API Keys에서 키를 만듭니다.
2. **GitHub에 올리기:** 이 폴더를 GitHub 저장소로 올립니다. `.gitignore`가 `node_modules`와 `.env`를 빼 줍니다.
3. **Vercel 연결:** https://vercel.com 에서 New Project로 그 저장소를 고릅니다. Framework는 "Other", 빌드 설정은 비워 둡니다.
4. **환경변수 넣기:** Settings → Environment Variables에 아래 값을 넣고 다시 배포합니다.
   - `ANTHROPIC_API_KEY` = 1번에서 만든 키 (필수, 코드나 GitHub에 절대 넣지 마세요)
   - `SAJU_MODEL` = 쓸 모델 (선택, 기본값 `claude-opus-5-5`)
   - `SAJU_LIMIT_PER_HOUR` = IP당 시간당 AI 풀이 횟수 (선택, 기본값 5)
5. **도메인 연결 (선택):** Vercel Domains에서 산 도메인을 연결합니다.

## 비용 감
풀이 1건은 입력 약 1천 토큰, 출력(생각 포함) 약 2~4천 토큰입니다.
- `claude-opus-5-5` ($4 / $20 per 1M 토큰): 1건에 약 50~110원
- `claude-haiku-5-5` ($0.10 / $0.50): 1건에 약 1~3원. 대신 문장 품질이 떨어질 수 있습니다

Console의 Limits 메뉴에서 월 사용 한도를 꼭 걸어 두세요.

## 운영 시 주의
- 현재 횟수 제한은 서버 인스턴스 메모리에만 저장되는 간단한 방식입니다. 방문자가 늘면 Upstash Redis 같은 외부 저장소 기반 제한으로 바꾸세요.
- 서버는 출생 정보를 저장하거나 로그에 남기지 않습니다. 회원 기능이나 결과 저장을 붙이면 개인정보처리방침이 필요합니다.
