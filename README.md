# 아임헝그리 (imhungry)

**오늘 점심 뭐 먹지?** 알레르기와 최근에 먹은 음식을 보고 오늘 먹을 메뉴를 골라주는 서비스입니다.

- **추천**: 일반, 다이어트, 프로틴, 치팅, 속편한 모드. 고른 이유를 함께 보여줍니다.
- **사먹기 / 집에서**: 카카오맵·네이버지도 검색으로 연결하거나, 재료 체크와 조리 순서를 보여줍니다.
- **기록**: 추천과 상관없이 실제로 먹은 것을 달력에 남깁니다.
- **주간 리포트**: 추천 일치율과 식단 균형을 계산합니다.
- **계정**: 아이디와 비밀번호만 씁니다. 로그인하지 않아도 되고, 가입하면 이 기기에 쌓인 기록이 계정으로 옮겨집니다.
- **그림**: 메뉴 64개에 각각 맞는 그림(SVG)이 있습니다.

## 내 컴퓨터에서 실행

Node.js 22 이상이 필요합니다. 설정 없이 바로 켜지고, DB는 `.data/` 폴더에 자동으로 생깁니다.

```bash
npm install
npm run dev        # http://localhost:3000
```

| 명령 | 하는 일 |
|---|---|
| `npm test` | 추천, 리포트, 로그인, DB, GenRank 집계 테스트 |
| `npm run typecheck` | 타입 검사 |
| `npm run build` | 배포용 빌드 |
| `npm run art` | 음식 그림 다시 만들기 |
| `npm run genrank:check` | GenRank 음식 카테고리 확인 (`GENRANK_API_KEY` 필요) |

환경 변수는 [.env.example](.env.example), 배포 순서는 [docs/DEPLOY.md](docs/DEPLOY.md)에 있습니다.

## 구조

Next.js 하나에 화면과 API가 함께 있습니다.

```
src/app/            화면 주소와 API (src/app/api)
src/components/     화면 부품. store.tsx가 로그인 전/후/체험 데이터를 관리
src/lib/recommend.ts  추천 점수 계산
src/lib/report.ts     주간 리포트 계산
src/lib/server/     DB, 로그인, GenRank 수집 (서버에서만 실행)
src/data/           메뉴 64개, 재료별 알레르기 표
scripts/            음식 그림 생성, GenRank 확인 도구
public/food/        생성된 음식 그림
```

### 메뉴를 추가하려면

1. `src/data/menus.ts`에 한 줄을 추가합니다. 재료가 `src/data/ingredients.ts`에 없으면 거기에 먼저 넣습니다.
2. `scripts/build-food-art.mjs`에 같은 id로 그림을 추가하고 `npm run art`를 실행합니다.
3. `npm test`가 빠진 그림, 모르는 재료, 조리법에만 나오는 재료를 잡아줍니다.

## 추천 방법

1. 등록한 알레르기와 못 먹는 음식, 어제와 오늘 먹은 메뉴를 뺍니다. 알레르기는 어떤 모드에서도 풀리지 않습니다.
2. 남은 메뉴를 100점 만점으로 채점하고, 날마다 바뀌는 운 점수(최대 8점)를 더합니다.
3. 상위 5개 중 하나를 점수에 비례해 뽑습니다.

| 모드 | 최근과 안 겹침 | 영양 | AI 언급 | 취향 | 모드 맞춤 |
|---|---:|---:|---:|---:|---:|
| 일반 | 35 | 25 | 25 | 15 | 0 |
| 다이어트 | 20 | 15 | 25 | 10 | 30 |
| 프로틴 | 15 | 10 | 25 | 10 | 40 |
| 치팅 | 20 | 0 | 25 | 35 | 20 |
| 속편한 | 20 | 10 | 25 | 15 | 30 |

## GenRank 데이터

매주 화요일 오전 5시쯤(한국 시간) [GenRank API v2](https://www.genrank.com/api/v2/docs.md)에서 음식 질문의 AI 답변을 읽고, 메뉴 이름을 말한 AI 수를 세어 추천 점수에 씁니다. 세는 방법과 점수는 아임헝그리가 정한 것이며 GenRank의 공식 순위가 아닙니다. 답변 원문은 저장하지 않고 집계만 남깁니다. 키가 없거나 데이터가 아직 없으면 AI 점수를 빼고 추천하며, 화면에도 숫자를 지어내지 않습니다.

Source: [GenRank.com](https://www.genrank.com)

## 보안과 개인정보

- 비밀번호와 복구 코드는 scrypt로 변환해 저장합니다. 로그인 토큰은 해시만 저장하고 쿠키는 HttpOnly입니다.
- 다른 사이트에서 온 변경 요청을 거부하고, 로그인·가입·복구 시도 횟수를 제한합니다.
- 알레르기는 건강 정보라서 따로 동의한 사람 것만 서버에 저장합니다.
- API 키는 서버 환경 변수에만 둡니다. 저장소에 넣지 마세요.

## 한계

- 영양 정보와 재료는 흔한 1인분 기준 대략값입니다. 가게와 제품에 따라 다릅니다.
- 알레르기는 이 앱의 재료표로만 거릅니다. 먹기 전에 직접 확인해야 합니다.

## AI 도구 사용

기획 정리, 코드, 메뉴 데이터와 조리법 초안, 음식 그림 생성 스크립트에 Claude Code를 사용했습니다.

## 글꼴

[Black Han Sans](https://fonts.google.com/specimen/Black+Han+Sans), [Pretendard](https://github.com/orioncactus/pretendard) (SIL Open Font License 1.1)

made by qqppid and claude
