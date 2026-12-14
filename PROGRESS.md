# PROGRESS.md

## 현재 상태
- 완료된 마지막 단계: 8단계 — 🎉 MVP 완료
- 다음 할 일: 확장 후보 중 우선순위 정하기(아래 참고)

## 단계 체크리스트

| 단계 | 내용 | 완료 기준 | 상태 |
|---|---|---|---|
| 0 | 프로젝트 맥락 고정 | CLAUDE.md·PROGRESS.md 작성, git 첫 커밋 | ✅ |
| 1 | 프로젝트 스캐폴딩 | Next.js+TS+Tailwind, zustand·zod 설치, 폴더 구조, `npm run build` 성공 | ✅ |
| 2 | 데이터 스키마와 샘플 콘텐츠 | `lib/schema.ts` 5개 타입, 샘플 콘텐츠, Vitest 스키마 테스트 통과 | ✅ |
| 3 | 시나리오 콘텐츠 20개 | 카테고리 배분 준수, conditions 3개 이상, 테스트 통과 | ✅ |
| 4 | 교과 문항 90개 | 과목·스킬별 10개씩, level 1:2:1, answerIndex 분산, 테스트 통과 | ✅ |
| 5 | 아이 모드 화면 | `/`, `/play`, 읽어주기, 진행 저장, build 성공 | ✅ |
| 6 | 부모 모드 화면 | 부모 게이트, 옵션 프로필, 체크리스트 30개·화면·인쇄 CSS, build 성공 | ✅ |
| 7 | 사이드 퀘스트와 부모 리포트 | `/quest` 10문항, 결과 요약, 30초 리포트, build 성공 | ✅ |
| 8 | QA, 문서, 배포 준비 | docs/QA.md, 콘텐츠 검수, README, PWA manifest, build·테스트 통과 | ✅ |

## 단계별 기록
### 0단계
- CLAUDE.md(제품·스택·아동 UX·톤·개인정보·작업 규칙)와 PROGRESS.md 작성
- git 저장소 초기화 및 첫 커밋

### 1단계
- Next.js 16(App Router) + TypeScript + Tailwind 4 스캐폴딩, zustand·zod·vitest 설치
- 폴더: app/, components/, content/, lib/, docs/ (Node 26 환경이라 @types/node ^24로 맞춤)
- 기본 레이아웃(lang=ko, 시스템 한글 폰트), `npm run build` 성공

### 2단계
- `lib/schema.ts`: OptionProfile·Scenario·QuestItem·ChecklistItem·Progress Zod 스키마와 타입 (조건 필드는 `selfCare.toiletAlone`처럼 점 경로)
- 샘플 콘텐츠: 시나리오 3, 과목별 문항 3, 체크리스트 5
- `tests/content.test.ts`: 스키마·id 중복·참조 무결성 검사, `npm test` 통과

### 3단계
- `content/scenarios.json` 시나리오 20개(morning 3, classroom 4, lunch 3, toilet 2, friends 3, teacher 2, safety 2, after-school 1)
- 조건 시나리오 4개(통학버스·횡단보도=commute, 식판=lunch, 돌봄교실=afterSchool), 화장실 참기·단추·우유갑·식판·도움 요청 소재 포함
- 배분·조건 수·situation 문장 수 테스트 추가, 전체 통과

### 4단계
- `content/quests.json` 90문항: 과목 30개 × 스킬 3종 × 10개 (영어는 모두 promptAudio 영어 문장)
- level 23:45:22(과목별 레벨2 15개), answerIndex 30/30/30, 설명은 원리, 칭찬은 과정 중심
- 문항 수·스킬·레벨·정답 위치·promptAudio 테스트 추가, 전체 15개 통과

### 5단계
- `/` 랜딩(한 줄 소개·바로 시작하기·개인정보 미수집 안내), `/play` 카테고리(한 화면 3개씩 넘기기) → 상황 → 선택(무작위 순서) → 피드백 → 별
- `lib/tts.ts`(Web Speech, 미지원 시 🔇 비활성), `lib/store.ts`(Zustand persist, 손상 데이터 필드별 Zod 복구), `lib/conditions.ts`(프로필 조건 필터)
- 비권장 선택은 하늘색 카드 + "다시 해볼까?"만, 처음 완료 시 별 1개. 브라우저에서 흐름·저장 확인, build 성공

### 6단계
- `/parent/*` 부모 게이트(두 자리 덧셈, 틀리면 새 문제, 보호자 메뉴를 벗어나면 다시 잠김) + 상단 메뉴
- `/parent/profile` OptionProfile 전체를 버튼·스위치로 1분 내 설정, `/parent/checklist` 시기별 목록·완료 저장·진행률·인쇄용 CSS
- `content/checklist.json` 30개(D-90 5, D-60 6, D-30 7, D-7 7, 첫 주 5), 조건 연동 12개, 체크리스트 테스트 추가(18개 통과), build 성공

### 7단계
- `/quest` 과목 선택 → 10문항(스킬별 고르게, 쉬운 순, 아이 설정에 따라 레벨 조절) → 결과: 잘한 것·다음에 연습할 것·부모 칭찬 문구(점수·순위 없음). 틀리면 고른 칸만 흐리게 하고 "다시 해볼까?"
- questResults(첫 시도 정답 수/문항 수/마지막 시각)를 Progress에 저장, 한 판 끝내면 별 1개
- `/parent/report` 오늘 받은 별·해 본 이야기·연결된 parentTip·퀘스트 판 수·체크리스트 진행률을 한 화면에. 테스트 24개 통과, build 성공

### 8단계 — MVP 완료
- 엣지케이스(연타·뒤로 가기·손상 데이터·조건 0개·TTS 음성 없음·320px) 점검과 수정, `docs/QA.md` 기록
- 콘텐츠 검수: 비권장 피드백 6건에 재시도 여지 추가, 불안 표현 1건 완화, 톤·정답 위치 테스트 추가(총 38개 통과)
- README(실행·구조·콘텐츠 추가·Vercel/Cloudflare 배포), PWA manifest·아이콘, build·lint·test 통과

### 9단계 — 리서치 기반 콘텐츠 확장 + 펫 성장 게임
- `docs/RESEARCH.md`: 공공기관·교육청·육아 커뮤니티 자료를 정리(생활 자립, 2027학년도 취학 일정, 늘봄, 준비물, 분리불안, 하교 후 대화, 안전). 시나리오 29개·체크리스트 41개로 확장
- 펫 성장 시스템(`lib/pet.ts`, 스토어): 알 3색 중 고르기 → 이름 프리셋 고르기(직접 입력 없음) → 아이의 탐험·공부와 보호자 체크리스트로 성장치가 쌓여 5단계(알·아기·꼬마·예비 1학년·1학년 반짝이)로 모습이 바뀜. 체크리스트 성장치는 항목당 처음 한 번만, 쓰다듬기 하트 하루 5개, 오늘의 퀘스트 3개 → 보물상자
- 모바일 게임형 UI: SVG 펫(단계별 귀·새싹·노란 모자·책가방·배지), 학교가 보이는 배경, 유리 HUD·하단 탭, 부화/진화 연출·성장 토스트, 보상 패널, 도감(성장 기록·장소 배지·과목 배지), 보호자 화면 펫 카드. 테스트 47개·lint·build 통과

## 2차 확장 — 참고 앱 장점 흡수 (`docs/PROMPT-benchmark.md`)

### 1단계 — 콘텐츠 스키마 확장
- `lib/schema.ts`: 미니게임 13종(세기·모으기·가르기·시계·달력·듣고 고르기·따라쓰기·짝·순서·다른 그림·그림자·분류·패턴)을 판별 유니온으로 추가. 선택지 3개 이하·정답 포함·중복 없음·규칙 일치를 스키마에서 강제. 1학년의 하루·펫 라디오·그림책·감정(체크인 3개+카드) 스키마와 금지어 목록 추가
- 예시 콘텐츠: `minigames.json` 13개(종류별 1개), `dayflow.json` 장면 9개(기존 시나리오·미니게임 연결, 돌봄 조건 분기), `radio.json` 2편, `storybook.json` 2권, `emotions.json`(체크인 3, 카드 2). `lib/content.ts`에서 로드
- `tests/expansion.test.ts`: 스키마·참조 무결성·잘못된 데이터 거부 11건·금지어 검사. 테스트 77개·lint·build 통과

## 다음 확장 후보
1. 오프라인 지원(서비스 워커) — 학교 가는 차 안에서도 놀이
2. 녹음된 성우 음성 파일로 TTS 대체(기기 음성 편차 해소)
3. 시나리오별 일러스트(펫이 등장하는 장면 컷)
4. 기록 내보내기/가져오기(파일) — 기기 바꿔도 이어 하기, 여전히 서버 없음
5. 입학 후 2~4주 차 "적응 단계" 시나리오·체크리스트
