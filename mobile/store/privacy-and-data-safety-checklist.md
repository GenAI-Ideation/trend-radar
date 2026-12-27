# App Privacy (Apple) & Data Safety (Google Play) 체크리스트 — TREND RADAR

> 현재 설정 요약:
> - `monetization.admob.enabled`: `true`
> - `compliance.hasAds`: `true`
> - `compliance.collectsPersonalData`: `true`
> - `compliance.hasUserAccounts`: `false`
> - `monetization.analytics.provider`: `ga4`
> - `monetization.payments.iap.provider`: `none`

---

## 1. Apple App Store Connect — App Privacy (영양표) 체크리스트

> **중요 (AdMob 사용 시 필수):** Google Mobile Ads SDK는 광고 제공·부정 클릭 방지·성과 측정을 위해 아래 데이터를 수집합니다. 누락 시 심사 리젝 또는 추후 정책 경고 사유가 됩니다.

| 데이터 카테고리 | 선택 여부 | 용도 (Purposes) | 추적(Tracking) 여부 | 비고 |
| --- | --- | --- | --- | --- |
| **Device ID** (IDFA / Vendor ID) | [x] 예 | Third-Party Advertising, Analytics, Fraud Prevention | 예 (ATT 허용 시) | Google AdMob 필수 항목 |
| **Advertising Data** (광고 노출/클릭) | [x] 예 | Third-Party Advertising, Analytics | 예 | Google AdMob 필수 항목 |
| **Coarse Location** (IP 기반 대략적 위치) | [x] 예 | Third-Party Advertising, Analytics | 아니요 | AdMob SDK 기본 추정 |
| **Diagnostics** (Crash / Performance Data) | [x] 예 | App Functionality, Analytics | 아니요 | AdMob/앱 안정성 진단 |
| **Product Interaction** (사용 이벤트) | [x] 예 | Analytics, Third-Party Advertising | 예 | 애널리틱스/광고 SDK |
| **Contact Info (Email)** | [x] 예 | App Functionality | 아니요 | 로그인/고객지원용 |
| **Purchase History** | [ ] 아니요 | App Functionality, Analytics | 아니요 | RevenueCat/IAP 사용 시 |

---

## 2. Google Play Console — Data Safety (데이터 보안) 체크리스트

- [ ] **앱에서 필수 사용자 데이터 유형을 수집하거나 공유하나요?** → **예 (Yes)**
- [ ] **전송 중인 모든 사용자 데이터가 암호화되나요?** → **예 (HTTPS / TLS 적용)**
- [ ] **사용자가 데이터 삭제를 요청할 수 있는 방법을 제공하나요?** → **예** (`https://trend-radar-xi-taupe.vercel.app/account-delete`)
- [ ] **Google Play의 Families 정책을 준수하나요?** → 아동 대상 앱이 아닌 경우 해당 없음

### 데이터 유형별 체크 (Google AdMob 포함 기준)
- [x] **기기 또는 기타 ID (Device or other IDs):** 수집(Collected) + 공유(Shared) — 광고 또는 마케팅, 분석, 사기 방지
- [x] **위치 > 대략적인 위치 (Approximate location):** 수집 + 공유 — 광고 또는 마케팅, 분석
- [x] **앱 활동 > 앱 상호작용 (App interactions):** 수집 + 공유 — 분석, 광고 또는 마케팅
- [x] **앱 정보 및 성능 > 비정상 종료 로그 / 진단:** 수집 — 분석, 앱 기능
- [ ] **개인정보 > 이메일 주소:** 수집 — 계정 관리, 앱 기능
- [ ] **금융 정보 > 구매 내역:** 수집 — 앱 기능, 사기 방지

---

## 3. 심사 제출 직전 최종 확인
- [ ] `https://trend-radar-xi-taupe.vercel.app/app-ads.txt` 접속 시 `pub-3940256099942544` 확인
- [ ] `https://trend-radar-xi-taupe.vercel.app/privacy`, `/terms`, `/support`, `/account-delete` 모두 HTTP 200 응답 확인
- [ ] `monetization.admob.forceTestAdsInNonProd`가 `true`인지 확인 (개발/테스트 기기 무효 트래픽 방지)
- [ ] iOS `Info.plist`에 `GADApplicationIdentifier`, `NSUserTrackingUsageDescription`, `SKAdNetworkItems` 병합 확인
- [ ] Android `AndroidManifest.xml`에 `com.google.android.gms.ads.APPLICATION_ID` 병합 확인
