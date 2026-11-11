# 기니 디펜스 (Guinea Defense)

기니 키우기의 동화풍 그림체로 만든 측면 횡스크롤 성벽 디펜스 게임입니다.
왼쪽 기니 성벽을 키우고 궁수·포수·마법사·기사 기니를 배치해, 오른쪽에서 몰려오는 채소 몬스터와 보스를 막습니다.

## 실행

```bash
npm install
npx expo start --web      # 웹 (가장 빠른 확인)
npx expo start            # Expo Go / 개발 빌드
```

- Expo SDK 58, Expo Router, `@shopify/react-native-skia`, 가로 고정
- 개발 모드에서는 HUD 오른쪽 위에 `DEV +100K` / `무한` 골드 버튼이 나옵니다.

## 구조

| 경로 | 내용 |
|---|---|
| `src/game/` | 순수 TS 게임 로직 (엔진, 밸런스 테이블, 성벽 모델, 카메라). React 의존 없음 |
| `src/render/` | Skia 렌더러 (배경 → 성벽 → 유닛·몬스터 → 투사체 → 이펙트) |
| `src/ui/` | HUD, 업그레이드 패널, 배너 (기니 키우기 UI 킷 재사용) |
| `src/assets/manifest.ts` | 모든 이미지 require를 모아 둔 한 곳 |
| `docs/ASSETS.md` | 에셋 경로·용도·생성 기록, 가공 도구 사용법 |
| `tools/` | 생성 이미지 가공 스크립트 (크로마키·부품 추출·난간 누끼) |
| `scripts/sim.ts` | 헤드리스 밸런스 시뮬레이션 (`npx tsx scripts/sim.ts`) |

## 성장 시스템

- **성벽 강화**: 나무 → 돌 → 강화 성채 → 황금 왕성
- **층 확장**: 1~4층, 층마다 배치 자리 2개 (나무 성벽은 층별 완성형 이미지로 교체)
- **방어시설**: 성문(기사 출격), 망루, 포탑, 대포

## 확인

```bash
npx tsc --noEmit
npx expo lint
```
