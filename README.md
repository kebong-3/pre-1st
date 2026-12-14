# 내일은 1학년

초등학교 1학년 학교생활을 미리 놀이로 경험해 보는 웹앱입니다.

- 아이 모드
  - 1학년의 하루(`/day`): 교문부터 하교까지 장면을 이어 가는 모드, 이어 하기·완주 도장
  - 학교 탐험(`/play`): 학교생활 시나리오 29개
  - 공부 놀이(`/quest`): 한글·수·영어 소리·생활 놀이. 문항 90개 + 미니게임 13종 125개(세기·모으기·가르기·시계·요일·듣고 고르기·따라쓰기·짝·순서·다른 하나·그림자·분류·규칙), 지난 판 결과로 난이도 조절
  - 마음 놀이터(`/heart`): 마음 카드 6장(`/feelings`), 그림책 2권(`/book`), 펫 라디오 8편(`/radio`)
  - 자유 교실(`/classroom`), 펫 꾸미기(`/closet`), 도감(`/collection`)
  - 홈: 하루 한 번 기분 체크인, 펫의 오늘 추천 3가지
- 보호자 모드(`/parent`, 덧셈 게이트): 오늘·이번 주 리포트(인쇄), 입학 준비 체크리스트 41개(인쇄), 아이 설정
- 개인정보를 수집하지 않습니다. 서버·DB·로그인·분석·광고가 없고, 기록은 브라우저 localStorage에만 저장됩니다.

## 펫 성장 게임

처음 들어오면 알 3개 중 하나와 이름(프리셋 3개 중)을 고릅니다. 아이가 학교 탐험·공부 놀이·1학년의 하루·그림책·라디오를 하고, 보호자가 체크리스트를 처음 완료할 때마다 성장치가 쌓여 펫이 5단계로 자라며 모습이 바뀝니다. 단계·그림책·라디오·하루 완주·장소 배지로 꾸미기(모자 색 3·가방 무늬 3·이름표 스티커 6)를 얻습니다. 결제·무작위 뽑기는 없습니다. 성장 수치는 `lib/pet.ts`의 `STAGES`, `XP`에서 조정합니다. 근거 자료는 `docs/RESEARCH.md`.

## 실행 방법

Node.js 20.9 이상이 필요합니다.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 콘텐츠 스키마·QA 테스트 (Vitest)
npm run build    # 프로덕션 빌드
npm start        # 빌드 결과 실행
```

## 폴더 구조

```
app/                 라우트 (App Router)
  page.tsx           홈(알 고르기·펫 홈)
  day/               1학년의 하루
  play/ quest/       학교 탐험, 공부 놀이
  heart/ feelings/ book/ radio/   마음 놀이터, 마음 카드, 그림책, 펫 라디오
  classroom/ closet/ collection/  자유 교실, 꾸미기, 도감
  parent/            보호자: 게이트 레이아웃, 리포트(오늘·이번 주), 체크리스트, 아이 설정
  manifest.ts        PWA 매니페스트
components/
  ui.tsx             큰 버튼, 읽어주기 버튼 등 공용 UI
  game/              펫 SVG(표정·꾸미기), HUD, 홈, 진화 연출, 오늘 추천
  minigame/          미니게임 13종 플레이어, 아날로그 시계, 따라쓰기 캔버스
  day/ play/ quest/ feelings/ radio/ classroom/ parent/
content/             정적 콘텐츠 JSON (scenarios, quests, minigames, dayflow, radio, storybook, emotions, checklist)
lib/
  schema.ts          Zod 스키마와 타입, 아이 화면 금지어
  content.ts         JSON 로드 + 검증, 메타
  store.ts           Zustand persist 스토어 (필드별 Zod 복구)
  tts.ts / sfx.ts    읽어 주기(Web Speech), 효과음(Web Audio)
  pet.ts             성장 단계·XP·펫 대사
  quest.ts minigame.ts   판 구성·난이도 조절, 미니게임 고르기
  day.ts radio.ts emotion.ts classroom.ts decor.ts
  recommend.ts report.ts  오늘 추천, 주간 리포트
  josa.ts conditions.ts profile.ts
docs/                QA.md, RESEARCH.md, PROMPT-benchmark.md
tests/               Vitest 테스트
public/icons/        앱 아이콘
```

## 콘텐츠 추가 방법

콘텐츠는 모두 `content/*.json`에 있고, `lib/schema.ts`의 Zod 스키마로 검증됩니다. 고친 뒤 `npm test`가 통과해야 합니다.

### 시나리오 (`content/scenarios.json`)

```json
{
  "id": "lunch-spoon",
  "title": "숟가락을 떨어뜨렸어",
  "category": "lunch",
  "situation": "아이 눈높이 문장 2~3개. 주인공은 '너'.",
  "choices": [
    { "id": "a", "label": "…", "feedback": "…", "isRecommended": true },
    { "id": "b", "label": "…", "feedback": "그러면 이런 일이 생겨. 다시 해 볼까?", "isRecommended": false }
  ],
  "skillTags": ["급식"],
  "parentTip": "집에서 이렇게 연습해 보세요…",
  "difficulty": 1,
  "conditions": [{ "field": "lunch", "equals": "school" }]
}
```

- 선택지는 2~3개, `isRecommended: true`는 정확히 1개
- 비권장 피드백은 훈계·공포 없이 결과를 묘사하고 다시 고를 여지를 남깁니다(테스트로 검사)
- `conditions`의 `field`는 `commute`, `afterSchool`, `lunch`, `readingLevel`, `englishExposure`, `selfCare.*`, `social.*`
- `nextScenarioId`로 다음 이야기를 이어 줄 수 있습니다
- 3단계 기준(20개, 카테고리 배분)을 넘겨 늘릴 때는 `tests/content.test.ts`의 개수 검사도 함께 고쳐 주세요

### 문항 (`content/quests.json`)

- `choices`는 정확히 3개, `answerIndex`는 0~2. 정답 위치가 한쪽으로 몰리지 않게 섞어 주세요
- 영어 문항은 `promptAudio`에 영어 문장을 넣습니다
- `explanation`은 원리 설명, `praise`는 과정 칭찬("끝까지 들었네!")

### 체크리스트 (`content/checklist.json`)

- `phase`: `d-90` · `d-60` · `d-30` · `d-7` · `first-week`
- `why`, `howTo` 필수. 관련 시나리오가 있으면 `linkedScenarioId`

### 미니게임 (`content/minigames.json`)

- `kind` 13종(`count`·`combine`·`split`·`clock`·`calendar`·`listenPick`·`trace`·`match`·`order`·`odd`·`shadow`·`sort`·`pattern`), 공통 필드 `id`·`area`·`level`(1~3)·`prompt`·`praise`
- 선택지는 언제나 3개(튜플). `combine`은 합이 10 이하, `pattern`은 정답이 규칙과 맞아야 통과
- 영역(`area`)마다 30개 이상, 영어 10개 이상을 테스트로 확인합니다

### 1학년의 하루·라디오·그림책·감정

- `dayflow.json`: 장면 `{ id, place, time, title, narration, activity: { type: "scenario" | "minigame", id }, conditions? }`. 장면 수는 10개 이하
- `radio.json`: `{ id, title, emoji, lines(3줄 이상), minigameId?, parentQuestions: [질문, 질문] }`
- `storybook.json`: 2~12쪽, 쪽마다 `{ text, place, face }`
- `emotions.json`: 체크인 3개(`good`·`okay`·`worried`) + 감정 카드

### 문구 규칙(테스트로 검사)

- 아이 화면 금지어: `lib/schema.ts`의 `FORBIDDEN_WORDS`(시험·틀렸·점수·꼴찌·빨리·등수·탈락)
- 조사 자리표시(`을(를)`)·숫자 뒤 어색한 조사·겹친 띄어쓰기·번역투(`에 대하여` 등) 금지 — `tests/content-review.test.ts`
- 조사는 `lib/josa.ts`의 `iGa`·`eul`·`eun`·`euro`로 붙입니다

## 배포

모든 페이지가 정적으로 미리 렌더링되고 서버 기능을 쓰지 않습니다.

### Vercel

1. 저장소를 GitHub에 올립니다.
2. Vercel에서 **Add New → Project**로 저장소를 가져옵니다. 프레임워크는 Next.js로 자동 인식됩니다.
3. 환경 변수는 필요 없습니다. Deploy를 누르면 끝입니다.

### Cloudflare

Cloudflare에서 Next.js를 돌릴 때는 OpenNext 어댑터(`@opennextjs/cloudflare`)를 씁니다.

```bash
npm install -D @opennextjs/cloudflare wrangler
npx opennextjs-cloudflare build
npx opennextjs-cloudflare deploy
```

설정 파일(`wrangler.jsonc`, `open-next.config.ts`) 형식은 어댑터 버전에 따라 달라지므로 배포 전에 Cloudflare의 Next.js 안내 문서를 확인하세요.

## 홈 화면에 추가 (PWA)

`app/manifest.ts`와 아이콘이 있어 모바일 브라우저의 "홈 화면에 추가"로 앱처럼 쓸 수 있습니다. 오프라인 캐시는 아직 없습니다.
