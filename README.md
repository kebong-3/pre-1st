# 내일은 1학년

초등학교 1학년 학교생활을 미리 놀이로 경험해 보는 웹앱입니다.

- 아이 모드: 학교생활 시나리오 20개(`/play`), 한글·수·영어 소리 놀이 90문항(`/quest`)
- 보호자 모드(`/parent`, 덧셈 게이트): 오늘 30초 리포트, 입학 준비 체크리스트 30개(인쇄 가능), 아이 설정
- 개인정보를 수집하지 않습니다. 서버·DB·로그인·분석·광고가 없고, 기록은 브라우저 localStorage에만 저장됩니다.

## 펫 성장 게임

처음 들어오면 알 3개 중 하나와 이름(프리셋 3개 중)을 고릅니다. 아이가 학교 탐험·공부 놀이를 하고, 보호자가 체크리스트를 처음 완료할 때마다 성장치가 쌓여 펫이 5단계로 자라며 모습이 바뀝니다. 성장 수치는 `lib/pet.ts`의 `STAGES`, `XP`에서 조정합니다. 근거 자료는 `docs/RESEARCH.md`.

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
  page.tsx           랜딩
  play/              아이: 학교생활 시나리오
  quest/             아이: 한글·수·영어 놀이
  parent/            보호자: 게이트 레이아웃, 리포트, 체크리스트, 아이 설정
  manifest.ts        PWA 매니페스트
components/
  ui.tsx             큰 버튼, 읽어주기 버튼, 별 표시 등 공용 UI
  play/ quest/ parent/
content/             정적 콘텐츠 JSON (scenarios, quests, checklist)
lib/
  schema.ts          Zod 스키마와 타입 (콘텐츠·진행 상황)
  content.ts         JSON 로드 + 검증, 카테고리·과목 메타
  store.ts           Zustand persist 스토어 (손상 데이터 복구 포함)
  tts.ts             Web Speech API 추상화
  conditions.ts      아이 설정에 따른 콘텐츠 필터
  quest.ts           문항 고르기·결과 요약
  profile.ts         아이 설정 기본값·라벨
docs/QA.md           QA 기록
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
