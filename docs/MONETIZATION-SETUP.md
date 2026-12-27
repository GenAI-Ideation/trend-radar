# TREND RADAR 수익화 & 앱 출시 실전 체크리스트 (트랙 A: 콘텐츠·브리핑·광고형)

이 문서는 `monetize-kit` v1 파일럿 통합이 완료된 `trend-radar`에서 **주인이 실제 발급받은 ID·도메인·시크릿만 채워 넣으면 바로 웹 광고(AdSense)와 iOS/Android 앱(AdMob + Capacitor)을 출시할 수 있도록** 정확한 파일과 칸을 한눈에 정리한 실전 가이드입니다.

> **현재 안전 기본값 상태**
> - 웹 광고(`AdSlot`)와 GA4는 실제 환경변수가 설정되기 전까지 **화면에 아무것도 렌더링하지 않고 스크립트도 로드하지 않습니다(no-op)**.
> - 모바일 AdMob은 Google 공식 테스트 ID + `forceTestAdsInNonProd: true` 가드가 활성화되어 있어 개발/QA 중 무효 트래픽 정지를 방지합니다.
> - 프로덕션 빌드(`npm run build`)는 로컬 `monetize-kit` 경로 없이 Vercel에서 단독 빌드됩니다.

---

## 1단계: 도메인 & 운영자 기본 정보 확정 (`monetize.config.json`)

> **중요 (AdSense / AdMob 필수):** `*.vercel.app` 공유 서브도메인은 Google AdSense 심사 및 AdMob `app-ads.txt` 루트 도메인 인증이 제한될 수 있습니다. 개인 커스텀 도메인(예: `trendradar.kr` 또는 `trend-radar.app`)을 Vercel에 연결한 뒤 아래 칸을 채우세요.

파일: **`monetize.config.json`** (`app` 섹션)

| 항목 (JSON 경로) | 현재 기본값 | 바꿔 넣을 실제 값 |
| --- | --- | --- |
| `app.domain` | `trend-radar-xi-taupe.vercel.app` | 연결한 커스텀 루트 도메인 (예: `trendradar.app`) |
| `app.webUrl` | `https://trend-radar-xi-taupe.vercel.app` | `https://<커스텀 도메인>` |
| `app.bundleId` | `app.trendradar.mobile` | Apple Developer / Play Console에 등록할 고유 Reverse-DNS ID |
| `app.supportEmail` | `support@trend-radar.app` | 실제 수신 가능한 운영/문의 이메일 (개인정보·약관·지원 페이지에 자동 반영) |
| `app.makerName` | `Trend Radar Editorial` | 개인 개발자명 또는 사업자/팀명 (법적 페이지에 자동 반영) |

Vercel 환경변수도 함께 맞춰 주세요:
- `NEXT_PUBLIC_SITE_URL="https://<커스텀 도메인>"`

---

## 2단계: 웹 광고(Google AdSense) 켜기 — 환경변수 4개만 입력

AdSense 승인을 받은 뒤 **Vercel Project Settings → Environment Variables** (및 로컬 테스트 시 `.env.local`)에 아래 값을 추가하면 홈(`/`)·브리핑 상세(`/briefings/[slug]`)·트렌드 상세(`/trends/[slug]`)의 `<AdSlot>`이 자동으로 활성화됩니다.

| 환경변수 | 형식 예시 | 배치 위치 |
| --- | --- | --- |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | `ca-pub-1234567890123456` | 필수 — 미설정 시 스크립트 미로드 |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME` | `1234567890` | 홈(`/`): 트렌드 탐색기 하단 ~ 구독 배너 상단 |
| `NEXT_PUBLIC_ADSENSE_SLOT_BRIEFING` | `2345678901` | 브리핑 상세(`/briefings/[slug]`): 시그널 목록 하단 |
| `NEXT_PUBLIC_ADSENSE_SLOT_TREND` | `3456789012` | 트렌드 상세(`/trends/[slug]`): 본문 하단 ~ 관련 시그널 상단 |

추가로 `monetize.config.json`의 `monetization.adsense` 칸도 동일하게 채운 뒤 `npm run monetize:sync`를 실행하면 `public/ads.txt`가 자동 갱신됩니다:
- `monetization.adsense.publisherId` → `pub-XXXXXXXXXXXXXXXX`
- `monetization.adsense.clientId` → `ca-pub-XXXXXXXXXXXXXXXX`

> **주의:** Capacitor 네이티브 앱 내부(WebView)에서는 `<AdSlot>`과 AdSense 스크립트가 자동으로 꺼지고 Google AdMob 네이티브 SDK만 동작합니다(Google 정책 준수).

---

## 3단계: 모바일 앱 광고(Google AdMob) ID 채우기

AdMob 콘솔(`https://admob.google.com`)에서 iOS/Android 앱과 광고 단위(배너·전면)를 생성한 뒤, **`monetize.config.json`**의 `monetization.admob` 칸만 교체하세요.

| JSON 경로 | 현재 상태 (Google 공식 테스트 ID) | 실제 값 형식 |
| --- | --- | --- |
| `monetization.admob.publisherId` | `pub-3940256099942544` | `pub-XXXXXXXXXXXXXXXX` (16자리 숫자) |
| `monetization.admob.iosAppId` | `ca-app-pub-3940256099942544~1458002511` | `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY` |
| `monetization.admob.androidAppId` | `ca-app-pub-3940256099942544~3347511713` | `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY` |
| `monetization.admob.units.banner.ios` | `ca-app-pub-3940256099942544/2934735716` | `ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY` |
| `monetization.admob.units.banner.android` | `ca-app-pub-3940256099942544/6300978111` | `ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY` |
| `monetization.admob.units.interstitial.ios` | `ca-app-pub-3940256099942544/4411468910` | `ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY` |
| `monetization.admob.units.interstitial.android` | `ca-app-pub-3940256099942544/1033173712` | `ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY` |
| `monetization.admob.forceTestAdsInNonProd` | `true` | **절대 `true` 유지** (개발/프리뷰 무효 트래픽 정지 방지) |

값을 수정한 뒤 프로젝트 루트에서 한 번만 실행합니다:

```bash
npm run monetize:sync
```

이 명령이 자동으로 갱신하는 파일들:
- `public/app-ads.txt` & `public/ads.txt`
- `mobile/generated/native/capacitor.config.generated.ts`
- `mobile/generated/native/ios/Info.plist.snippet.xml` (ATT + SKAdNetworkItems 49개 포함)
- `mobile/generated/native/android/AndroidManifest.snippet.xml`
- `mobile/store/app-store-connect.md`, `mobile/store/google-play-console.md`, `mobile/store/privacy-and-data-safety-checklist.md`
- `mobile/public/offline.html`

---

## 4단계: GA4 애널리틱스 켜기 (선택)

Vercel 환경변수에 아래 1개만 입력하면 `app_open`, `core_action` (공유·뉴스레터 구독), `ad_impression` 이벤트가 자동으로 GA4로 전송됩니다(미설정 시 안전 no-op).

| 환경변수 | 예시 | 비고 |
| --- | --- | --- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-ABC1234DEF` | `monetize.config.json`의 `monetization.analytics.measurementId`에도 입력 가능 |
| `NEXT_PUBLIC_MONETIZE_ANALYTICS_CONSOLE` | `true` | 로컬 디버깅 시 브라우저 콘솔에 이벤트 출력 (프로덕션은 비워둠) |

---

## 5단계: 스토어 식별자 & Capacitor 네이티브 빌드 (`mobile/`)

파일: **`monetize.config.json`** (`release` 섹션)

| JSON 경로 | 현재 기본값 | 바꿔 넣을 실제 값 |
| --- | --- | --- |
| `release.iosTeamId` | `YOUR_TEAM10` | Apple Developer 10자리 Team ID |
| `release.ascAppId` | `0000000000` | App Store Connect 숫자 Apple ID |
| `release.androidPackageName` | `app.trendradar.mobile` | Google Play Console 패키지명 (`app.bundleId`와 일치 권장) |
| `release.playTrack` | `internal` | `internal` / `alpha` / `beta` / `production` |

네이티브 프로젝트 생성 및 스니펫 1회 병합:

```bash
npm run monetize:sync
cd mobile
npm install
npm run add:ios
npm run add:android
# 1회 수동 병합:
# - mobile/generated/native/ios/Info.plist.snippet.xml -> mobile/ios/App/App/Info.plist
# - mobile/generated/native/android/AndroidManifest.snippet.xml -> mobile/android/app/src/main/AndroidManifest.xml
npm run sync
```

스토어 등록 문구 및 영양표/데이터 보안 작성은 아래 자동 생성 파일을 그대로 참고하세요:
- `mobile/store/app-store-connect.md`
- `mobile/store/google-play-console.md`
- `mobile/store/privacy-and-data-safety-checklist.md`

---

## 6단계: GitHub Actions 워크플로우 활성화 및 Secrets 등록

CI 워크플로우 템플릿 3종은 `mobile/ci-templates/workflows/`에 보관되어 있습니다. 실제 시크릿을 등록한 뒤 아래 명령으로 `.github/workflows/`에 복사해 활성화하세요:

```bash
mkdir -p .github/workflows
cp mobile/ci-templates/workflows/*.yml .github/workflows/
```

> **GitHub 푸시 권한 주의 (`workflow` 스코프):** `.github/workflows/*.yml` 파일을 GitHub OAuth(`gh`)로 푸시하려면 토큰에 `workflow` 스코프가 필요합니다. 푸시 전 1회 아래 명령으로 권한을 갱신하세요:
> ```bash
> gh auth refresh -h github.com -s workflow
> ```

자동 검증(`web-release-check.yml`) 및 앱 스토어 배포(`ios-testflight.yml`, `android-play-internal.yml`)를 사용하려면 GitHub 저장소 `Settings → Secrets and variables → Actions`에 아래 값을 등록하세요.

### Repository Variables
| 이름 | 예시 | 용도 |
| --- | --- | --- |
| `LIVE_BASE_URL` | `https://trendradar.app` | 웹 배포 후 컴플라이언스/SEO 스모크 체크 대상 URL |
| `IOS_BUNDLE_ID` | `app.trendradar.mobile` | Fastlane iOS Appfile 식별자 |
| `ANDROID_PACKAGE_NAME` | `app.trendradar.mobile` | Fastlane Android 패키지명 |
| `ASC_KEY_IS_BASE64` | `false` (또는 `true`) | `ASC_KEY_CONTENT`가 Base64 인코딩인지 여부 |

### Repository Secrets
| 이름 | 플랫폼 | 설명 |
| --- | --- | --- |
| `ASC_KEY_ID` | iOS | App Store Connect API Key ID |
| `ASC_ISSUER_ID` | iOS | App Store Connect Issuer ID |
| `ASC_KEY_CONTENT` | iOS | `.p8` 파일 원문 (또는 Base64 문자열) |
| `APPLE_TEAM_ID` | iOS | 10자리 Apple Developer Team ID |
| `MATCH_GIT_URL` | iOS (선택) | Fastlane Match 인증서 저장소 URL |
| `MATCH_PASSWORD` | iOS (선택) | Fastlane Match 암호화 비밀번호 |
| `ANDROID_KEYSTORE_BASE64` | Android | `base64 -i release.keystore` 결과 |
| `ANDROID_KEYSTORE_PASSWORD` | Android | Keystore 비밀번호 |
| `ANDROID_KEY_ALIAS` | Android | Key Alias 이름 |
| `ANDROID_KEY_PASSWORD` | Android | Key 비밀번호 |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Android | Google Cloud Service Account JSON 키 원문 |

---

## 7단계: 배포 직전 최종 자동 검증 명령어

모든 실제 ID를 채우고 웹 배포를 마친 뒤 아래 명령으로 전체 통과(0 errors, 0 placeholders)를 확인하세요:

```bash
# 1) 산출물 동기화
npm run monetize:sync

# 2) 프로덕션 빌드 및 정적 검증
npm run typecheck && npm run lint && npm run build

# 3) 라이브 배포 URL 대상 Compliance · app-ads.txt · ads.txt · robots.txt 스모크 체크
npm run monetize:doctor -- --strict-placeholders --live https://<커스텀-도메인>
```
