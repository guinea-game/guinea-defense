# 기니 디펜스 에셋 관리

모든 이미지 `require()`는 [src/assets/manifest.ts](../src/assets/manifest.ts) 한 곳에서만 합니다 (Metro는 정적 require만 지원).
manifest에 이미지가 없는 부품은 렌더러가 코드로 그린 대체 그래픽을 씁니다. 그래서 아트를 부품 하나씩 바꿔 끼울 수 있습니다.

## 폴더 구조

| 경로 | 용도 | 출처 |
|---|---|---|
| `assets/shared/monsters/*-{idle,hit,die}-strip.webp` | 몬스터 7종 + 보스 5종 (160px 프레임, 왼쪽을 봄) | 기니 키우기에서 복사 |
| `assets/shared/guinea/*` | 기존 동료 기니. 일부(witch/chef/plain/cowboy/detective/explorer/samurai/boxer/nurse)는 `src/ui/kit.ts`의 `cityPortraits`로 기니도시 건물 마스코트·원정대 발견 기니에 재사용 중, 나머지는 레퍼런스용 | 기니 키우기에서 복사 |
| `assets/shared/effects/*` | 타격·마법구·코인·폭발 pixelfx 스트립 | 기니 키우기에서 복사 |
| `assets/shared/ui/*`, `icons/*`, `currency/*` | 9-slice 패널·버튼·게이지, 아이콘 | 기니 키우기에서 복사 |
| `assets/shared/fonts/*` | Maplestory Bold, 빙그레체 | 기니 키우기에서 복사 |
| `assets/shared/sfx/*`, `bgm/*` | 효과음 / 들판·보스·타이틀 BGM (출처: `sfx/SOURCES.md`, `docs/THIRD-PARTY-NOTICES.md`) | 기니 키우기에서 복사 |
| `assets/defense/units/<unit>/<unit>-<anim>-strip.webp` | 궁수·포수·마법사·기사 기니 (4프레임 × 160px, 오른쪽을 봄) | Higgsfield 생성 |
| `assets/defense/wall/wood/stages/stage<N>-cover<F>.webp` | 각 단계·층의 **앞 난간 누끼** (말뚝·성가퀴만, 틈은 투명). 기니 위에 덮어 그려 난간 뒤에 선 것처럼 보이게 함 | `npx tsx tools/make-all-covers.mts`로 생성 |
| `assets/defense/wall/wood/stages/stage1~4.webp` | 나무 성벽 완성형 요새 1~4층. 층 업그레이드 시 이미지를 통째로 교체. 배치 자리·난간 영역 규격은 `src/game/config/wallStages.ts` | Higgsfield 생성 (사용자 레퍼런스 기반) |
| `assets/defense/wall/<tier>/<part>.webp` | 성벽 부품: floor, battlement, plinth, gate, tower (turret/cannon/banner는 미사용 — 깃발은 코드로 그리는 벡터) | Higgsfield 생성 |
| `assets/defense/bg/bg-panorama.webp` | 하늘(구름 없음) + 설산 + 풍차 마을·성 + 흙길 + 초원 (1824×862, 아랫단이 바닥 잔디 띠와 맞닿음) | 사용자 제공 이미지 |
| `assets/defense/bg/ground.webp` | 바닥: 잔디 + 아래로 깊은 흙 (929×1380, 가로로만 반복). `node tools/process-ground.mjs <원본> assets/defense/bg/ground.webp`로 가공 (흰 배경 투명 처리, 좌우 이음매 보정) | 사용자 제공 이미지 |
| `assets/defense/mine/*.webp` | 지하 광산: 방(room)·암반(rock)·입구와 광차·광석·소품. `node tools/process-mine.mjs <에셋 시트> assets/defense/mine` (macOS 14+, 배경 제거는 기기 내 Vision) | 사용자 제공 이미지 |
| `assets/shared/guinea/guinea-explorer-hamster-idle-strip.webp` (광부) | 광부 기니 임시 그림. 곡괭이·불꽃은 코드로 그림 (`src/render/layers/mine.ts`) | 기니 키우기 공용 에셋 |
| `assets/defense/monsters/{mushroom,boss-mushroom}-{idle,hit,die}-strip.webp` | 발이 땅에 닿도록 다시 자른 버섯. `node tools/ground-mob.mjs assets/defense/monsters <원본 스트립>...` | `assets/shared/monsters` 원본 가공 |
| `assets/defense/monsters/` 나머지 | 추가 몬스터 10종 + 보스 7종 (160px 프레임, 발 위치 맞춤). `node tools/import-mob.mjs ../guinea/assets/sprites assets/defense/monsters <이름>...` | 기니 키우기 `assets/sprites` 가공 |
| `assets/defense/bg/clouds/big1~6.webp`, `small1~7.webp` | 전투 배경 위를 흘러가는 구름 (가까운 층 6 + 먼 층 7). `node tools/process-clouds.mjs <시트> assets/defense/bg/clouds <접두어> [붙일 간격px]` (큰 구름 `big 4`, 작은 구름 `small`) | 사용자 제공 이미지 |
| `assets/defense/bg/title.webp` | 타이틀 화면 전용 배경 (1824×862, ~19:9 — 폰 뷰포트 비율과 거의 일치) | 사용자 제공 이미지 |
| `public/canvaskit.wasm` | 웹 Skia 런타임 (`npx setup-skia-web`) | @shopify/react-native-skia |

티어 폴더: `wood` (나무 성벽), `stone` (돌 성벽), `fortress` (강화 성채), `gold` (황금 왕성).

## 생성 기록 (Higgsfield, gpt_image_2_6, quality high, 2k)

| 에셋 | Job ID | 메모 |
|---|---|---|
| 궁수기니 4×3 (대기/공격/환호) | `0687e3ff-4adf-4002-a059-20f2b9400c98` | 기본 기니 대기·공격 프레임을 레퍼런스로 사용 |
| 포수기니 4×3 | `55769c43-fb94-4958-ba40-4820a975d714` | 같은 레퍼런스 |
| 마법사기니 4×3 | `62ef544b-83f2-43b4-9ab9-2af988962ed9` | 같은 레퍼런스 |
| 기사기니 4×3 (대기/걷기/공격) | `f4c20e81-2843-40fa-b734-04c6eeca746f` | 같은 레퍼런스 |
| 나무 성벽 부품 4×2 | `1bdaa78e-ce43-490c-932e-6b2e69f8611f` | 투명 배경 |
| 돌 성벽 부품 4×2 | `1217b7ba-77d3-4771-b5b6-1cd6fd771718` | 투명 배경 |
| 강화 성채 부품 4×2 | `a706f117-4bc1-4524-8637-a44d1ab6085f` | 투명 배경 |
| 황금 왕성 부품 4×2 | `fab4e067-5808-455e-a802-1c5b838df211` | 투명 배경 |
| 파노라마 배경 | `b9d2ce05-602a-4af9-99a5-0b8de186b1ba` | 21:9, 구름 없음 (구름은 코드로 흘려 보냄) |
| 지면 스트립 | `a8be2f7f-0c71-4fad-aa16-1f7da8087634` | 21:9, 가로 타일 |
| 나무 성벽 완성형 1~4층 (A안 채택) | `9d1350dd-3ccd-4b84-808e-687f6ccfcf74` | 사용자 레퍼런스 첨부, 투명 배경, `SINGLE_ROW=1 MAX_EDGE=1200`으로 1:1 추출 |
| (미채택) 완성형 B안 | `645c302b-0836-4a2e-a658-3ad7aa597752` | |
| (폐기) 층별 모듈 쌓기 방식 | `71cee017-…`, `7c33d79b-…` | 층마다 모듈을 쌓는 방식은 이음새·겹침 조정이 어려워 완성형 교체로 변경 |
| (폐기) 강화 성채 초판 | `15536dfa-2ea3-443f-bd16-5b95ca625e38` | 크로마키 지시를 무시하고 글로우가 들어가 재생성함 |

프롬프트 원칙: 레퍼런스 기니와 **같은 털 색·체형·외곽선·3/4 시점**을 명시하고, 여러 프레임은 **한 장의 그리드**로 생성합니다 (프레임 간 그림체가 흔들리지 않도록).
캐릭터 시트는 `#00FF00` 단색 크로마키, 성벽 부품은 `background: transparent`로 생성했습니다.

## 가공 도구

```bash
# 캐릭터 그리드 → 행별 스트립 (크로마키는 G>150,R<120,B<120 strict만 적용)
node tools/process-sheet.mjs <sheet.png> 4 3 assets/defense/units/archer archer idle,attack,cheer

# 투명 성벽 시트 → 부품별 PNG (연결 영역 감지, 반투명 글로우 제거, 내용 영역으로 트림)
node tools/extract-parts.mjs <sheet.png> assets/defense/wall/stone
```

난간 누끼: `tools/make-covers.mjs`가 난간 띠 윗줄(뒷벽)에서 굵은 외곽선을 넘지 않게 flood-fill해 말뚝 사이 뒷벽을 투명하게 만들고, 모폴로지 열림으로 얇은 선 찌꺼기를 지웁니다. `wallStages.ts`의 띠(cover)를 바꾸면 `npx tsx tools/make-all-covers.mts`를 다시 실행하세요. 띠 윗변은 말뚝 끝보다 위에 있어야 합니다.

완성형 단계 추가 시: 4단계를 한 장의 시트에서 같은 스케일로 생성·추출해야 1층이 단계마다 같은 자리에 겹칩니다. `SINGLE_ROW=1 MAX_EDGE=1200 node tools/extract-parts.mjs <sheet> <outDir> stage1,stage2,stage3,stage4` 후, 층별 발 높이·배치 x·난간 영역(px)을 `wallStages.ts`에 기록하세요.

새 아트를 추가할 때: 파일을 위 구조에 넣고 → `manifest.ts`에 require 추가 → 이 문서 표에 한 줄 기록.
