# We might meet…

Minkyeong Jo의 참여형 사운드 작업 *We might meet…* 의 웹사이트입니다.
React + Vite로 만들었고, 백엔드와 유료 서비스 없이 GitHub + Vercel로 배포합니다.
디자인 방향은 [`DESIGN.md`](DESIGN.md)에 있습니다.

---

## 1. 실행 · 빌드

필요한 것: **Node.js 20.19 이상** (또는 22.12 이상)

```bash
npm install        # 처음 한 번 (package-lock.json이 생기면 같이 커밋하세요)
npm run dev        # http://localhost:5173 — 개발 화면 (플레이스홀더 보임)
npm run build      # dist/ — 공개용 빌드 (빈 섹션 숨김)
npm run preview    # 공개용 빌드를 로컬에서 확인
npm run dev -- --host   # 같은 Wi-Fi의 휴대폰에서 보기
```

### 개발 화면과 공개 빌드의 차이

아직 받지 않은 내용(텍스트, 사진, 날짜 등)은 이렇게 처리됩니다.

- `npm run dev`에서는 검은 **Placeholder** 태그와 점선 상자로 보입니다. 어디에 무엇을 넣으면 되는지 `site.js` 경로까지 적혀 있습니다.
- `npm run build`(배포)에서는 **빈 섹션, 빈 정보 행, 미디어 없는 지도 타일이 모두 숨겨집니다.** 아무것도 지어내 보여주지 않습니다.
- `Draft text` 표시는 최종 문구로 바꿔야 하는 초안이라는 뜻이고, 개발 화면에서만 보입니다.

## 2. 구조

```
src/content/site.js    ← 내용은 전부 여기서 수정
src/pages/             ← Home, About, Participate, Installation, Sound, Documentation
src/components/        ← 지도(MapLayer, MapArchive), Gallery, Media, AudioPlayer, Pending …
src/styles/            ← tokens / base / layout / components / pages
public/assets/
  silhouettes/         ← silhouette-a.svg, silhouette-b.svg (사이트용 벡터)
    source/            ← 보내주신 원본 SVG (보관용)
  posters/             ← poster-a.jpg, poster-b.jpg
  documentation/  installation/  audio/   ← 앞으로 넣을 파일
```

내비게이션: About · Participate · Installation · Sound · Documentation (제목 "We might meet…"을 누르면 홈으로).
홈 화면에는 위쪽 바가 없고, 다른 페이지에만 있습니다.

## 3. 내용 넣기 — `src/content/site.js`

| 넣을 것 | 위치 |
|---|---|
| About 최종 텍스트 | `about.text` (문단 하나당 문자열 하나) |
| 참여 방법 01–05, 준비물 | `participation.steps`, `participation.requirements` → 최종 문구로 바꾼 뒤 `draft: false` |
| 설치 장소 · 기간 · 시간 | `installation.location`, `.dates`, `.hours` (Participate와 Installation에 같이 표시) |
| Installation 텍스트 · 재료 · 크기 | `installation.description`, `.materials`, `.dimensions` |
| Installation 사진 | `installation.views` (전경), `.details` (디테일), `.negativeSpace` (사이 공간) |
| Sound 텍스트 | `sound.description` |
| 전체 사운드트랙 (선택) | `sound.soundtrack.src` — 넣기 전까지 플레이어가 나타나지 않음 |
| 파형 이미지 (원본만) | `sound.waveform.src`, `.alt` |
| Documentation (Providence — 2026) | `iterations[0].sections.<섹션>` |
| 프로젝트 정보 · 크레딧 | `iterations[0].info`, `.credits`, `.acknowledgments` |
| 이메일 · SNS | `credits.contact` |
| 지도 위 타일 | `mapModules` |
| 지도에 조각 위치 표시 | `installation.lat`, `installation.lng` (값이 있을 때만 작은 네모로 표시) |

### 사진 · 영상 넣기 (모든 갤러리 공통 형식)

1. 파일을 `public/assets/...`에 넣습니다. 예: `public/assets/documentation/providence-2026/`
   - 사진: 긴 변 2400px 이하 JPG (품질 80–85)
   - 영상: Vimeo/YouTube embed URL(권장) 또는 MP4(H.264) + 대표 이미지
2. 해당 배열에 항목을 추가합니다.

```js
{ id: 'urban-01', type: 'photo', size: 'l',
  src: 'assets/documentation/providence-2026/urban-01.jpg',
  alt: '(사진에 실제로 보이는 것)', caption: 'Poster on Westminster Street',
  date: '2026-05-03', location: 'Downtown Providence' },

{ id: 'film', type: 'video', size: 'xl',
  embed: 'https://player.vimeo.com/video/000000000', caption: 'We might meet… — Providence, 2026' },

{ id: 'blender-seq', type: 'sequence', size: 'm', caption: 'Waveform to form',
  images: [{ src: 'assets/…/01.jpg', alt: '…' }, { src: 'assets/…/02.jpg', alt: '…' }] },

{ id: 'field-note-01', type: 'text', size: 's', caption: 'Field note', date: '2026-05-04',
  text: '(직접 기록한 관찰 / 참여자 기록)' },
```

- `size`: `xl`(전체 폭) / `l` / `m` / `s`
- `date`, `location`은 없으면 빼도 됩니다 (표시 안 됨).

### Documentation 섹션 (Providence — 2026)

`film` · `urban` · `participation` · `installation` · `identity` · `soundProcess` · `sculptureProcess` · `technical`
제작 과정 자료(Blender, 파형→형태 실험, 3D 프린팅, 받침대 제작)는 `sculptureProcess`, Ableton 화면은 `soundProcess`, 참여 앱·프로토타입은 `technical`에 넣습니다.

### 다음 도시 / 다음 버전 추가

`iterations` 배열에 `providence-2026`과 같은 모양의 객체를 하나 더 추가하면 됩니다. Documentation 목록과 주소(`/documentation/<id>`)가 자동으로 생깁니다. 실제로 진행한 것만 추가하세요.

### 지도 타일 링크

- 타일은 페이지(`/sound`)나 기록 항목(`/documentation/providence-2026/<항목 id 또는 섹션 이름>`)으로 연결할 수 있습니다.
- `placeholder: true`인 타일(조각, 필름, 참여)은 `image`를 넣기 전까지 공개 빌드에서 숨겨집니다.
- PROVIDENCE의 동작:
  - 마우스: 올리면 지도가 열리고, 클릭하면 Providence — 2026 기록으로 이동합니다.
  - 터치: 첫 탭에 지도가 열리고, 두 번째 탭에 이동합니다.
  - 키보드: 포커스하면 열리고, Enter를 누르면 이동합니다.

## 4. 실루엣 · 포스터

- 사이트의 `silhouette-a.svg`와 `silhouette-b.svg`는 원본 고해상도 실루엣에서 만든 벡터입니다. 보내주신 Asset_3 / Asset_4와 비율이 같다는 것을 확인했습니다(0.5826 / 0.4680).
  - 보내주신 SVG는 안에 1247px 래스터가 들어 있어서 `source/` 폴더에 보관만 했습니다.
  - Illustrator에서 **패스(벡터)로 내보낸 SVG**가 있으면 같은 이름으로 교체하면 됩니다.
- 포스터 이미지는 `public/assets/posters/`의 파일을 같은 이름으로 교체하면 됩니다.

## 5. GitHub + Vercel 배포

```bash
git init && git add . && git commit -m "We might meet… website"
git branch -M main
git remote add origin https://github.com/<계정>/we-might-meet.git
git push -u origin main
```

[vercel.com](https://vercel.com) → Add New… → Project → 저장소 선택. Vite로 자동 인식됩니다. 그대로 Deploy하면 되고, 이후 `main`에 push할 때마다 자동으로 다시 배포됩니다.
`vercel.json` 덕분에 `/documentation/providence-2026` 같은 주소로 바로 들어오거나 새로고침해도 페이지가 열립니다.

## 6. 지도 (OpenStreetMap → 로컬 SVG)

지도는 외부 타일 서버를 쓰지 않습니다. OpenStreetMap의 실제 데이터(도로, 건물, 강과 바다, 공원, Providence 시 경계)로 만든 SVG 한 장(`public/assets/map/providence.svg`)을 사이트와 함께 배포합니다. API 키도, 유료 서비스도 필요 없습니다.

- **만들기:** `npm run map` — Overpass API에서 Providence 일대 OSM 데이터를 받아 SVG로 그립니다(1–3분). 범위는 `site.js`의 `map.bounds`를 따릅니다.
- **배포:** `npm run build` 전에 `prebuild`가 자동으로 실행되어, SVG가 없을 때만 새로 만듭니다. 그래서 Vercel에서도 그대로 동작합니다. 다만 매 배포마다 데이터를 받지 않도록, 한 번 `npm run map`으로 만든 SVG를 GitHub에 커밋해 두는 것을 권장합니다.
- **갱신:** OSM 데이터를 새로 반영하려면 SVG를 지우고(또는 그냥) `npm run map`을 다시 실행해 커밋합니다.
- **출처:** 지도 데이터 © OpenStreetMap contributors (ODbL). 지도 오른쪽 아래와 SVG 파일 안에 표시됩니다.
- **색:** 기본은 회색입니다. PROVIDENCE를 활성화하면 SVG 안의 실제 지형 요소가 `map.colors`(site.js) 색으로 바뀝니다 — 물(강·바다) `#01C7F6`, 땅·공원 `#F6F6BE`, 건물 밝은 회색, 도로 회색.

## 7. 접근성

- 스킵 링크, focus 표시, 페이지 이동 시 제목으로 포커스가 이동합니다.
- 라이트박스는 Esc와 ←/→로 조작합니다.
- `prefers-reduced-motion`이 켜져 있으면 애니메이션이 꺼집니다.
- 사진의 `alt`는 실제 내용을 직접 써 주세요.
