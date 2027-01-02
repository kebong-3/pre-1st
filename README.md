# 내일은 1학년

초등학교 1학년 학교생활을 미리 놀이로 경험해 보는 웹앱입니다.

- 아이 모드
  - 1학년의 하루(`/day`): 교문부터 하교까지 장면을 이어 가는 모드, 이어 하기·완주 도장
  - 학교 탐험(`/play`): 학교생활 시나리오 29개
  - 공부 놀이(`/quest`): 한글·수·영어 소리·생활 놀이. 문항 90개 + 미니게임 13종 125개(세기·모으기·가르기·시계·요일·듣고 고르기·따라쓰기·짝·순서·다른 하나·그림자·분류·규칙), 지난 판 결과로 난이도 조절
  - 마음 놀이터(`/heart`): 마음 카드 9장(`/feelings`), 그림책 2권(`/book`), 펫 라디오 8편(`/radio`)
  - 자유 교실(`/classroom`), 펫 꾸미기(`/closet`), 도감(`/collection`)
  - 홈: 3D 새싹 마을. 이야기 「잠든 새싹 종」 8장을 따라 이웃을 만나고 생활 놀이를 하면 마을이 바뀜
  - 마을에서 과일 흔들기·조개 줍기·보물 파기·곤충과 물고기 관찰(날마다 새로, 자연 도감에 기록), 놀이터·무지개 실로폰·공·고양이·분수 물쇼
  - 생활 놀이(`/life/[id]`) 8종: 우유팩 열기·실내화·책가방·급식·화장실과 손 씻기·횡단보도·사물함·손 들고 말하기
  - 탐험 수첩(`/notebook`): 새싹 도장·연습장·포포의 편지
- 보호자 모드(`/parent`, 덧셈 게이트): 오늘·이번 주 리포트(인쇄), 입학 준비 체크리스트 41개(인쇄), 아이 설정
- 개인정보를 수집하지 않습니다. 서버·DB·로그인·분석·광고가 없고, 기록은 브라우저 localStorage에만 저장됩니다.

## 펫 성장 게임

처음 들어오면 동물 친구 7종(토끼·고양이·강아지·곰·병아리·아기 공룡·말랑이) 중 하나, 알 색 3가지 중 하나, 이름(동물별 프리셋 3개 중)을 고릅니다. 아이가 학교 탐험·공부 놀이·1학년의 하루·그림책·라디오를 하고, 보호자가 체크리스트를 처음 완료할 때마다 성장치가 쌓여 펫이 5단계로 자랍니다(부화·진화 연출, 성장 앨범). 홈에서는 쓰다듬기·간지럼·꼭 안기·문지르기·간식·공놀이·노래로 놀 수 있고 펫은 표정 16가지로 반응하며 눈으로 손가락을 따라봅니다(놀이는 성장치를 주지 않음). 활동으로 꾸미기 32개(모자·안경·목·가방·이름표·배경)와 색 3가지를 더 얻고, 동물·색은 언제든 바꿀 수 있습니다. 결제·무작위 뽑기·희귀 등급은 없습니다. 성장 수치는 `lib/pet.ts`의 `STAGES`, `XP`, 꾸미기는 `lib/decor.ts`, 동물은 `lib/species.ts`에서 조정합니다. 기획 근거는 `docs/PLAN-pet-v3.md`, 근거 자료는 `docs/RESEARCH.md`.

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
  life/[id]/         생활 놀이 8종
  notebook/          탐험 수첩
  manifest.ts        PWA 매니페스트
components/
  ui.tsx             큰 버튼, 읽어주기 버튼 등 공용 UI
  game/              펫 SVG(동물 7종·표정 16종, PetDecor 꾸미기), 홈 놀이(PetPlayground), 성장 연출(Evolution), HUD, 오늘 추천, 시간대 배경
  minigame/          미니게임 13종 플레이어, 아날로그 시계, 따라쓰기 캔버스
  life/              생활 놀이 공통 틀(LifeShell)·끌기 도구(kit)·게임 8종(games/)
  village/           3D 마을, 이야기 대화·할 일 카드·장 끝 축하(StoryHud), 이웃·마을 변화(StoryWorld),
                     풍경(Scenery)·동물과 날씨(Critters)·찾기(Gather)·놀이 소품(Playthings)
  day/ play/ quest/ feelings/ radio/ classroom/ parent/
content/             정적 콘텐츠 JSON (scenarios, quests, minigames, dayflow, radio, storybook, emotions, checklist)
lib/
  schema.ts          Zod 스키마와 타입, 아이 화면 금지어
  content.ts         JSON 로드 + 검증, 메타
  store.ts           Zustand persist 스토어 (필드별 Zod 복구)
  tts.ts / sfx.ts    읽어 주기(풀잎TTS → 기기 음성), 효과음(Web Audio)
  recorded.ts        친구들의 미리 만든 목소리(출처: public/voice/CREDITS.md)
  pulip.ts / pulip-voices.ts  풀잎TTS 재생, 인물마다 다른 목소리 값(출처: public/tts/CREDITS.md)
  pet.ts             성장 단계·XP·펫 대사
  quest.ts minigame.ts   판 구성·난이도 조절, 미니게임 고르기
  day.ts radio.ts emotion.ts classroom.ts decor.ts
  species.ts petTalk.ts growth.ts   동물 친구, 상호작용 대사, 성장하면 생기는 것
  backup.ts daypart.ts   기록 저장·불러오기, 낮·저녁·밤
  life.ts story.ts cast.ts  생활 놀이 단계, 이야기 8장, 등장인물
  bgm.ts             절차적 배경음악(Web Audio)
  recommend.ts report.ts  오늘 추천, 주간 리포트
  josa.ts conditions.ts profile.ts
docs/                QA.md, RESEARCH.md, PLAN-pet-v3.md, STORY-BIBLE.md, LIFESKILL-GUIDE.md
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
