# Trend Radar Mobile Wrapper (`mobile/`)

`monetize-kit` 기반으로 생성된 Trend Radar 전용 Capacitor iOS/Android 하이브리드 앱 래퍼입니다.

## 기본 동작 방식
- 원격 HTTPS 웹 서비스(`monetize.config.json`의 `app.webUrl`)를 로드하므로, 매시 발행되는 브리핑과 웹 UI 개선이 앱 재심사 없이 즉시 반영됩니다.
- 네트워크 단절 시 `public/offline.html` 오프라인 폴백 화면이 표시되며, 온라인 복구 시 자동 새로고침됩니다.
- 웹앱의 `MonetizeRuntime`이 Capacitor 환경을 감지하면 **iOS ATT → Google UMP → AdMob 초기화(비프로덕션 테스트 ID 강제 가드)** 및 **네이티브 공유·햅틱·Safe Area**를 자동 연결합니다.

## 로컬 초기 세팅 순서

```bash
# 1. 저장소 루트에서 최신 monetize.config.json 산출물 동기화
npm run monetize:sync

# 2. Capacitor 의존성 설치
cd mobile
npm install

# 3. 최초 1회 네이티브 플랫폼 프로젝트 생성
npm run add:ios
npm run add:android

# 4. 생성된 네이티브 XML 스니펫 1회 병합
# - iOS:     mobile/generated/native/ios/Info.plist.snippet.xml -> mobile/ios/App/App/Info.plist
# - Android: mobile/generated/native/android/AndroidManifest.snippet.xml -> mobile/android/app/src/main/AndroidManifest.xml

# 5. 동기화 및 IDE 열기
npm run sync
npm run open:ios
npm run open:android
```

## 스토어 제출 체크리스트 & CI 템플릿
- App Store Connect 템플릿: [`store/app-store-connect.md`](./store/app-store-connect.md)
- Google Play Console 템플릿: [`store/google-play-console.md`](./store/google-play-console.md)
- App Privacy / Data Safety 체크리스트: [`store/privacy-and-data-safety-checklist.md`](./store/privacy-and-data-safety-checklist.md)
- GitHub Actions CI/CD 템플릿: [`ci-templates/workflows/`](./ci-templates/workflows/) (활성화 시 `.github/workflows/`로 복사 후 `gh auth refresh -h github.com -s workflow` 필요)
- 전체 실제 ID 입력 및 GitHub Secrets 가이드: [`../docs/MONETIZATION-SETUP.md`](../docs/MONETIZATION-SETUP.md)
