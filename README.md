# 홈앤힐 경쟁사 광고·반응 모니터 (네이버 전용)

가구 브랜드 **홈앤힐**과 경쟁사의 네이버 내 **언급량·고객 반응·쇼핑 클릭 추이·광고 소재**를 매일 한국 시간 오전 9시에 모아 GitHub Pages 한 주소에서 보여줍니다. PC가 꺼져 있어도 GitHub 서버에서 실행됩니다. (삼진어묵 모니터와 같은 구조, 메타·구글 제외)

## 무엇이 자동이고 무엇이 수동인가

| 자동 수집 (공식 API) | 수동 등록 (자동 수집 불가) |
|---|---|
| 뉴스·블로그·카페 언급, 문장 기준 긍정/부정·이슈 분류, 쇼핑인사이트 클릭 지수 | 브랜드검색 PC/MO, 파워링크, 쇼핑검색광고, GFA, 스마트스토어 기획전 |

## 경쟁사 추가

`config/brands.json` 의 `brands` 배열에 한 줄씩 추가합니다.

```json
{ "id": "brandx", "name": "경쟁사명", "query": "검색어", "mustInclude": ["경쟁사명"], "exclude": [], "needCategory": false }
```

- `mustInclude`: 제목·본문에 이 중 하나가 있어야 집계
- `needCategory: true`: 브랜드명이 일반 단어와 겹칠 때, `categoryWords`(가구·침대 등) 중 하나가 함께 나와야 집계
- 경쟁사를 처음 넣을 때 `shopping.anchor`도 매주 클릭이 꾸준한 경쟁사 id로 바꿉니다
- `shoppingKeyword`: 쇼핑인사이트 검색어(없으면 `query`)

## 키워드별 업체 비교

`config/brands.json` 의 `keywordCompare.keywords` 에 키워드를 추가·삭제합니다. '홈앤힐데이베드'처럼 업체명+키워드 검색어의 쇼핑 클릭 지수를 비교합니다. 네이버는 '데이베드' 검색 후 클릭을 업체별로 나눠 주지 않습니다.

## 처음 한 번 설정

1. GitHub 저장소를 만들고 이 폴더를 올립니다.
2. **Settings → Pages → Source** 를 **GitHub Actions** 로 바꿉니다.
3. **Settings → Secrets and variables → Actions** 에 아래 값을 넣습니다.

| 이름 | 용도 |
|---|---|
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 공통 키 (네이버 클라우드 NAVER API HUB) |
| `NAVER_NEWS_*`, `NAVER_CAFE_*`, `NAVER_SHOP_*` (선택) | 종류별로 다른 앱 키를 쓸 때 |

4. **Actions → 홈앤힐 경쟁사 모니터링 자동 수집 → Run workflow** 로 바로 실행할 수 있습니다.

## 로컬 실행

```
$env:NAVER_CLIENT_ID='...'; $env:NAVER_CLIENT_SECRET='...'
node scripts/collect.mjs
node scripts/build.mjs   # _site 폴더 생성
```

## 참고

- 긍정/부정은 직접 만족·불만을 말한 문장만 잡고, 구매 링크가 있는 글은 홍보로 분류합니다(`scripts/lib.mjs`). 이슈·프로모션은 키워드 목록 기반 추정치입니다.
- 카페 글은 API가 게시일을 주지 않아 ‘처음 수집된 날’ 기준으로 집계합니다. 첫 실행 때 받은 과거 글은 기준선으로 저장합니다.
- 수동 등록 방식·데이터 구조는 삼진어묵 모니터와 같습니다 (`data/manual/*.json`).
