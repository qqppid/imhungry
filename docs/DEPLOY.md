# Vercel 배포 순서

화면의 메뉴 이름은 조금 바뀔 수 있습니다. 키와 비밀번호는 Vercel 화면에만 넣고, 채팅이나 저장소에는 올리지 마세요.

## 1. 코드 준비하기

이 저장소를 내 GitHub 계정으로 **Fork**합니다. 연결한 뒤에는 `main`에 올린 커밋이 바로 배포됩니다.

> 비공개 저장소를 Vercel 무료(Hobby)로 배포하면, Vercel은 커밋 작성자가 Vercel 계정 주인인지 확인합니다. 공개 저장소에는 이 제한이 없습니다. ([Vercel 문서](https://vercel.com/docs/deployments/troubleshoot-project-collaboration))

## 2. Vercel 가입하고 가져오기

1. <https://vercel.com/signup>에서 **Hobby**를 고르고 **Continue with GitHub**로 가입합니다.
2. **Add New → Project**에서 이 저장소를 **Import**합니다. 안 보이면 **Adjust GitHub App Permissions**에서 저장소를 허용합니다.
3. Framework가 Next.js로 잡혔는지만 보고 **Deploy**를 누릅니다. 이 상태로는 뽑기와 기록만 쓸 수 있고, 식단표에는 가게가 나오지 않습니다.

## 3. 데이터베이스 붙이기 (식단표와 로그인에 필요)

1. 프로젝트의 **Storage → Create Database → Neon**을 고릅니다.
2. 지역은 **Singapore**, 요금제는 **Free**를 고르고 이 프로젝트에 연결합니다. 다른 지역을 골랐다면 `vercel.json`의 `regions`도 가까운 곳으로 바꿉니다.
3. **Settings → Environment Variables**에 `DATABASE_URL`이 생겼는지 확인합니다. 테이블은 첫 요청 때 자동으로 만들어집니다.

## 4. 나머지 환경 변수

**Settings → Environment Variables**에서 Production에 추가합니다.

| 이름 | 값 |
|---|---|
| `CRON_SECRET` | 32자 이상 무작위 문자열. `openssl rand -hex 32`로 만들 수 있습니다 |
| `GENRANK_API_KEY` | GenRank에서 받은 `grk_…` 키 |
| `NEXT_PUBLIC_SITE_URL` | 내 도메인. 비우면 `https://imhungry.co.kr`. 공유 주소와 QR, 검색용 주소에 들어갑니다 |
| `NEXT_PUBLIC_CONTACT_EMAIL` | 문의용 메일. 화면에 공개되니 전용 메일을 쓰세요. 비우면 GitHub 이슈로 안내합니다 |

넣은 다음 **Deployments → 최신 배포의 ⋯ → Redeploy**를 눌러야 적용됩니다.

## 5. 도메인 연결

1. **Settings → Domains**에서 `imhungry.co.kr`을 추가합니다. `www.imhungry.co.kr`도 추가하고 `imhungry.co.kr`로 넘어가게 합니다.
2. 도메인을 산 곳의 **DNS 레코드 관리**에 Vercel 화면이 알려준 값을 그대로 넣습니다. 보통 이런 모양입니다.

   | 종류 | 이름 | 값 |
   |---|---|---|
   | A | `@` (또는 빈칸) | Vercel 화면의 IP |
   | CNAME | `www` | Vercel 화면의 주소 |

3. 네임서버는 그대로 둡니다. `@`에 이미 있는 다른 A·AAAA 레코드는 지웁니다.
4. Vercel에 **Valid Configuration**이 뜨면 끝입니다. 몇 분에서 길면 하루쯤 걸리고, https 인증서는 자동으로 붙습니다.

## 6. AI 데이터 처음 받기

따로 할 일은 없습니다. 식단표를 처음 열면 그 동네부터 답변을 받아 오고, 화면이 1분 안에 저절로 바뀝니다. 나머지 동네는 이어서 받습니다. 기다리지 않고 한꺼번에 받으려면 **Settings → Cron Jobs**에서 `/api/cron/genrank`의 **Run**을 누릅니다.

이후에는 날마다 오전 5시대(한국 시간)에 새 주가 나왔는지 확인합니다. 새 주가 없으면 `/runs`만 두 번 부르고 끝납니다.

실패하면 로그에 이유가 나오고, 다음에 멈춘 곳부터 이어서 받습니다. 주마다 질문을 300개쯤 읽으니 GenRank 키의 하루·한 달 한도를 확인하세요. "음식 카테고리를 찾지 못함"이면 컴퓨터에서 `.env.local`에 키를 넣고 `npm run genrank:check`를 실행해, 쓸 카테고리의 key를 `GENRANK_CATEGORIES`에 넣습니다.

## 7. 확인

- [ ] `https://imhungry.co.kr`에 강남 식단표가 가게, 값과 함께 나온다
- [ ] **팀 채팅에 보내기**로 복사한 주소를 다른 기기에서 열면 같은 식단이 보인다
- [ ] 뽑기가 메뉴를 골라준다
- [ ] 가입하고 복구 코드가 나온다
- [ ] 다른 기기에서 로그인하면 같은 기록이 보인다
- [ ] 개인정보 처리방침에 문의할 곳이 보인다

## 비용과 제한

Vercel Hobby는 **비상업적 개인 용도** 전용입니다. 광고나 유료 기능을 붙이면 Pro로 바꿔야 합니다. ([Vercel 이용 기준](https://vercel.com/docs/limits/fair-use-guidelines))
