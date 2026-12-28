# 오늘의 콘텐츠 자동 제작 가이드 (카드뉴스 · 캡션 · 블로그 · 뉴스레터)

TREND RADAR에 올라온 최신 AI·기술 브리핑 중 **가장 반응이 좋고 실무에 쓸모 있는 이슈 1건**을 자동으로 골라, 인스타그램·스레드·X·블로그·뉴스레터에 바로 올릴 수 있는 콘텐츠 세트를 한 번에 뽑아 주는 기능입니다.

> 디자인 툴을 열거나 문장을 채널마다 새로 고쳐 쓸 필요 없이, **명령어 1줄**로 6장 고해상도 카드뉴스(PNG)부터 블로그 글·도표·뉴스레터까지 모두 완성됩니다.

---

## 1. 명령어 1줄로 오늘의 카드뉴스·블로그·캡션 뽑기

터미널에서 아래 명령어 1줄만 실행하면 됩니다.

```bash
npm run monetize:content:daily
```

실행이 끝나면 `generated/daily-content/<오늘날짜>-<이슈이름>/` 폴더 안에 아래 결과물이 한꺼번에 저장됩니다.

| 결과물 | 파일 위치 | 어디에 바로 쓰나요? |
| --- | --- | --- |
| **5줄 요약표** | `delivery-summary.md` | 오늘 어떤 이슈가 뽑혔는지, 파일이 어디 있는지 10초 만에 확인 |
| **카드뉴스 6장 (고화질)** | `cardnews/slide-01.png` ~ `06.png` | 인스타그램·스레드 캐러셀에 바로 업로드 (`2160×2700` 선명한 이미지) |
| **카드뉴스 한눈에 보기** | `cardnews/preview-sheet.html` | 브라우저로 열면 6장을 한 화면에 모아 검수 가능 |
| **복붙 캡션 & 릴스 대본** | `captions.md` | 인스타/스레드 본문, X(트위터) 글, 30초 릴스 대본, 저장용 체크리스트 |
| **SEO 블로그 글 + 도표** | `blog/article.md`, `blog/article.html`<br>`blog/diagram.svg`, `blog/naver-blog.md` | 자체 블로그·애드센스용 심층 글 + 깔끔한 요약 도표 + 네이버 블로그용 원고 |
| **뉴스레터 초안** | `newsletter.md` | 유용한 정보 80% + TREND RADAR 안내 20% 구조의 발송용 메일 초안 |

### 자주 쓰는 보조 옵션

```bash
# 1) 파일은 만들지 않고, 오늘 어떤 이슈가 뽑히는지 + 품질 검사만 미리 보기
npm run monetize:content:daily -- --dry-run

# 2) 원하는 특정 이슈를 직접 지정해서 만들기
npm run monetize:content:daily -- --slug 2026-12-28-h04-nvidia-ai-euv-capacity-share

# 3) 이미 한 번 만든 이슈를 다시 만들고 싶을 때 (--force 추가)
npm run monetize:content:daily -- --slug 2026-12-28-h04-nvidia-ai-euv-capacity-share --force

# 4) 이미지(PNG) 변환 없이 글·도표·미리보기만 빠르게 뽑기
npm run monetize:content:daily -- --no-render
```

---

## 2. 매일 자동 실행 연결 시 동작 흐름

매일 아침 정해진 시각(예: 오전 8시 30분)에 자동 실행을 걸어 두면 아래 5단계가 사람 손 없이 자동으로 돌아갑니다.

1. **최신 브리핑 불러오기**
   TREND RADAR 공개 웹(`https://trend-radar-xi-taupe.vercel.app/api/trends`)에서 방금 발행된 최신 브리핑 이슈들을 가져옵니다.
2. **오늘의 Top 1 자동 선정 (중복 방지 포함)**
   각 이슈를 **실용성(35점) + 화제성(35점) + 수치·비교·검증 근거(30점)** 기준으로 채점해 1위를 고릅니다. 이미 만들었던 이슈는 `generated/daily-content/.published-history.json`에 기록되어 자동으로 건너뜁니다.
3. **v4 브리프 자동 변환 & 문구 다듬기**
   선정된 이슈의 수치·쟁점·커뮤니티 반응을 6장 카드뉴스와 블로그·뉴스레터 형식에 맞춰 자동 정리합니다. 딱딱한 AI 설명체(`~합니다`, `~됩니다`)와 과한 이모지(`🚀 ✨ 🔥`)는 자동으로 걷어내고, TREND RADAR 원문 브리핑·무료 구독 링크를 CTA에 자동 삽입합니다.
4. **자동 품질 검수 (경고 0건 통과 필수)**
   슬라이드당 글자 수가 너무 많지 않은지, 말투·이모지·블로그 근거표가 모두 갖춰졌는지 자동으로 검사합니다. 경고가 1건이라도 있으면 결과물을 만들지 않고 멈춥니다.
5. **4대 채널 산출물 생성 & 배달 요약 작성**
   카드뉴스 6장 PNG, 복붙 캡션, SEO/네이버 블로그 글과 도표, 뉴스레터를 한 번에 생성하고, 운영자가 바로 확인할 수 있게 `delivery-summary.md`에 5줄 요약과 파일 경로를 적어 둡니다.

> **안심 포인트:** 자동 제작 결과물은 모두 `generated/` 폴더에 임시 저장되며 `.gitignore`로 차단되어 있어, 웹사이트 코드나 Vercel 배포에는 전혀 영향을 주지 않습니다.

---

## 3. 결과물 검수 및 인스타·스레드·블로그 발행 순서 (5분 루틴)

제작이 끝난 뒤 아래 순서대로 5분만 확인하고 올리면 됩니다.

### 1단계: 10초 눈 검수
- `delivery-summary.md`를 열어 오늘 선정된 이슈 제목과 QA 통과(0경고) 여부를 확인합니다.
- `cardnews/preview-sheet.html`을 브라우저로 열거나 `slide-01.png` ~ `slide-06.png` 6장을 훑어보며 글자 잘림이나 어색한 줄바꿈이 없는지 확인합니다.

### 2단계: 인스타그램 & 스레드 올리기 (1분)
- `cardnews/slide-01.png` ~ `slide-06.png` 6장을 순서대로 선택해 올립니다.
- `captions.md`의 **1번(인스타그램 / 스레드 캐러셀 캡션)** 내용을 그대로 복사해 붙여 넣고 발행합니다.

### 3단계: X(트위터) 올리기 (30초)
- `captions.md`의 **2번(X 단건 고밀도 포스트)** 내용을 복사합니다.
- 표지 이미지 `cardnews/slide-01.png` 1장을 함께 첨부해 올립니다.

### 4단계: 블로그 올리기 (2분)
- **자체 블로그 / 티스토리 / 워드프레스:** `blog/article.md`(또는 `blog/article.html`) 본문을 붙여 넣고 `blog/diagram.svg` 도표를 함께 올립니다.
- **네이버 블로그:** `blog/naver-blog.md`에 표시된 `[이미지 삽입 가이드]` 자리에 `cardnews/slide-01.png` ~ `06.png`를 순서대로 넣어 발행합니다.

### 5단계: 뉴스레터 발송 또는 예약 (1분)
- `newsletter.md`의 제목(Subject), 미리보기 문구(Preview Text), 본문을 뉴스레터 도구에 복사해 예약 발송합니다.

---

## 참고: 브랜드 디자인·계정 정보 바꾸기

카드뉴스 테마, 포인트 색상, SNS 계정 핸들, 안내 문구는 프로젝트 루트의 `monetize.config.json` 파일 안 `content` 항목에서 한 번에 관리합니다.

- `themePreset`: `"fluted-glass"` (기본 리브드 글래스 오로라 테마)
- `accentColor`: `"#7DD3FC"` (아이스 시안 포인트 색 1종)
- `brandHandle`: `"@trendradar.kr"`
- `ctaUrl`: `"https://trend-radar-xi-taupe.vercel.app"`
- `disclosureText`: 블로그·뉴스레터 하단에 자동으로 붙는 안내 문구
