# 변준영 · introduce-me

게임 개발자 및 콘텐츠 크리에이터 변준영의 프로젝트, 개발 지식, 설명 콘텐츠와 커뮤니티 활동을 소개하는 정적 포트폴리오입니다.

- 공개 페이지: https://jun1188.github.io/introduce-me/
- 구성: HTML / CSS / Vanilla JavaScript. 외부 라이브러리·분석 추적·쿠키 없음.
- 배포: GitHub Pages custom Actions. 정확한 Preview 승인과 CI, 소유자의 GitHub deployment 승인을 거친 main 커밋만 배포합니다.
- 로컬 실행: `python3 -m http.server 8000`
- 정적 확인: `node --check app.js`

## 기록 및 공개 범위

초기 약력은 2026-11-12 기준. 본인이 제공한 약력, 개인 포트폴리오에서 검토한 공개 가능한 경력 요약, 공개 프로젝트와 IDIOTS 홈페이지를 종합했습니다. 규모는 본인 기록의 근사치이며 실시간 수치가 아닙니다. 개인문서 원문·비밀키·연락처·내부 링크는 포함하지 않습니다. 확인되지 않은 수상이나 프로젝트별 기여율을 만들지 않습니다.

## 공개 근거

- [CoreDawn](https://github.com/Jun1188/CoreDawn): 게임 장르, 기술 스택, 개발 상태. 담당 업무는 본인 포트폴리오 기록.
- [모두의 카페 / ai-hack-gameJam](https://github.com/Jun1188/ai-hack-gameJam): 게임잼 날짜와 프로젝트. 제작진은 게임 내 크레딧 기반.
- [IDIOTS](https://jun1188.github.io/idiots/): 동아리 공개 활동 아카이브. 동아리 창립·운영, Unidev 역할, 기업 교류, ID_con 등은 본인 활동 기록을 반영.

프로젝트 이미지는 IDIOTS 공개 사이트에서 검토·공개된 CoreDawn 아이콘 및 모두의 카페 타이틀 화면만 재사용했습니다. 게임·이미지 등 각 저작물의 권리는 원저작자와 제작진에게 있습니다. 새 배포 저장소에 임의의 오픈소스 라이선스를 부여하지 않았습니다.

## 디자인과 접근성

동아리 홈페이지의 저채도 컬러, 기록 중심 편집, 점 격자 표현을 이어받되 개인의 역할을 읽기 쉬운 에디토리얼 형식으로 재구성했습니다. 배경색 전환과 낮은 강도의 등장 모션, 프로젝트 필터를 제공합니다. 키보드 탐색, 본문 바로가기, reduced-motion, 모션 끄기, 인쇄 스타일, 모바일 단일 열을 지원합니다.


## 2026-11-12 구성 개편

- 첫 화면은 게임 개발자·콘텐츠 크리에이터 정체성과 작업을 강조합니다. 학력은 배경/이력에 배치합니다.
- CS·메모리, 자료구조·알고리즘, 렌더링 파이프라인, 게임개발 경험을 구분합니다. 학습 항목은 전문 숙련도나 최적화 성과를 증명하는 지표가 아닙니다.
- C++와 AX 멘토링 자료 제작 경험을 요약하며 개인 Drive 원문·링크는 공개하지 않습니다.
- 전체/게임/툴 필터와 기존 프로젝트 역할, 커뮤니티 이력을 보존합니다. 씬 에디터는 포함하지 않습니다.
- Hub와 Shared Context는 실제 공개된 발췌본 범위만 안내합니다.

검증: PR과 main 푸시에서는 `Verify portfolio`가 HTML 구조·공개 링크·활동 데이터·JavaScript 문법을 정적으로 검사합니다. 실제 레이아웃과 인터랙션은 별도 `Browser review (manual)` 워크플로를 수동 실행해 PC·모바일·키보드·모션·JavaScript 비활성 화면에서 확인합니다. 브라우저 검사는 자동 병합의 필수 조건이 아닙니다. 로컬에서도 Playwright Chromium을 설치하고 HTTP 서버를 실행한 뒤 `python tests/test_browser.py`로 검사할 수 있습니다.

### GitHub activity snapshot
`data/github-activity.json` contains unauthenticated GitHub public-profile calendar counts, not commit-only counts. Profile settings may include anonymized private contributions; no private names or content are accessed. The calendar is rendered into HTML, so it works offline and with JavaScript disabled. Top three active months are explicitly date-labeled; zero-contribution months are omitted, but zero days within active months remain. Annual summaries preserve all recorded activity.

Refresh and validate:
```sh
python scripts/refresh_activity.py
python scripts/render_activity.py
python tests/test_activity_data.py
python tests/test_content.py
```
The refresh fails on duplicate/missing dates or disagreement with GitHub annual totals. Per-day counts are parsed from GitHub tooltips, never inferred from colour levels. Collection is scheduled twice monthly. The resulting draft PR is reviewed before publication. This is a snapshot, not a live feed.

### Career clarification
Mentoring and leadership additions reflect the owner's direct statement: C++ major mentoring every semester in 2025–2026, annual mathematics mentoring; UNIDEV representative/event-team officer and IDIOTS founder/president. No unverifiable event-specific assignment or award was added.

### 2026-12-04 · 최근 프로젝트와 기여 기록
11월 14일 이후 공개 저장소와 커밋을 확인해 윷토체스, Chaos Tank Arena의 담당 범위, OpenGL 실습, AI Hub Lite 공개 범위, IDIOTS 웹 운영 기록을 갱신했습니다. 윷토체스의 새 명세와 구현된 데모, Hub의 최신 공개 소스 검사와 Releases 설치 파일 버전은 각각 구분합니다.

잔디는 공개 프로필 스냅샷이며, 개별 커밋·저장소 작업량이나 비공개 작업의 목록은 아닙니다. `Refresh portfolio GitHub activity` Action은 매월 1일·15일 09:17 KST에 공개 데이터와 링크를 수집하고 정적으로 검사합니다. 변경이 있으면 검토용 브랜치와 draft PR을 만들며, main에 직접 push하거나 Pages build를 요청하지 않습니다. Actions의 PR 생성 권한이 없다면 검토용 브랜치와 artifact를 제공해 수동 PR을 열 수 있습니다. 수동 실행의 기존 `publish` 입력은 이제 검토 후보 생성만 의미합니다. 데이터 변경도 같은 Preview/승인/Release 절차를 따릅니다.

### 프로젝트 링크 자동 연결
카드의 프로젝트명·역할·근거는 사람이 관리합니다. 새 저장소의 이름과 링크만 자동으로 추가하려면 Jun1188 계정 소유의 공개 저장소에 GitHub 토픽 `portfolio`를 지정하세요. 같은 Action이 월 2회 이름과 저장소 URL만 추가합니다. 비공개·포크·아카이브·비활성 저장소 및 이미 링크한 저장소는 제외합니다. 토픽을 떼면 다음 정상 실행에서 자동 목록 링크가 제거되며, 기존 카드의 수동 링크는 유지됩니다.

## 검토 전에는 공개 배포하지 않는 절차

### 최초 설정 (저장소 관리자 UI에서 한 번)

1. **Settings → Pages → Build and deployment → Source**를 `GitHub Actions`로 전환합니다. `Deploy from a branch`가 남아 있다면 main 병합만으로 배포되므로 게이트가 무효입니다. 전환 전 PR 병합 금지.
2. **Settings → Environments → github-pages**에서 Required reviewers를 **Jun1188 한 명**으로 설정합니다. Deployment branches and tags를 Selected branches and tags로 지정하고 **branch main 하나만** 허용합니다. Admin bypass 허용을 끕니다. 소유자 계정으로 병합하고 직접 승인할 수 있도록 Prevent self-review는 켜지 않습니다 (별도 승인자가 생기면 다시 설정).
3. main 브랜치에 직접 push/삭제/force-push를 제한하고 PR과 필요한 CI 검사를 요구하는 보호 규칙을 설정합니다. workflow 파일/게이트 파일의 변경도 소유자 검토 없이 병합하지 않습니다. 자동 갱신 PR이 필요한 경우 Settings → Actions → General에서 Actions의 PR 생성 권한을 허용하거나 후보 브랜치에서 직접 PR을 엽니다.

설정이 실제로 적용되었는지 확인해야 합니다. 관리자 권한이 있는 계정은 시스템 설정을 다시 바꿀 수 있으므로 코드만으로 절대적인 우회 불가능성을 주장하지 않습니다. 운영 중에는 설정 변경과 우회 승인 금지. 공식 문서: [Pages source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [deployment environment](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).

### 변경마다 반복

1. main 대신 PR 브랜치에서 작업합니다. `Preview candidate (public artifact only)`와 `Verify portfolio`가 정확한 PR head SHA를 검사합니다. browser 검사는 별도 수동 실행입니다.
2. 성공한 Preview candidate의 `portfolio-preview-candidate-<head>` artifact를 동일 SHA의 인증된 Vercel Preview에 배포하고 소유자에게 일반 URL을 전달합니다. **이 저장소는 공개이므로 Actions artifact도 공개입니다. artifact 자체가 비공개 Preview가 아닙니다.** Vercel 보호 설정과 익명 접근 차단을 확인합니다. 공개 URL에는 우회 토큰이나 임시 공유 키를 넣지 않습니다.
3. 소유자가 실제로 Preview를 확인한 뒤, 두 검사 완료 이후 **병합 전에** PR에 다음 두 줄을 직접 남깁니다 (회신 내용에 맞춰 실제 SHA/URL 입력):
   ```
   Preview 승인: <40자 PR head SHA>
   Preview URL: https://<보호된 고유 Vercel deployment>.vercel.app
   ```
   새 commit/재검사로 승인 대상이 변경되면 다시 검토합니다. 이 댓글은 소유자의 검토 기록이며, 이를 대신 생성하지 않습니다.
4. PR 병합 후 `Release approved portfolio`가 현재 main SHA와 PR의 merge SHA, exact head tree, 성공한 최신 PR 검사, owner 댓글 생성 시각 및 Preview artifact를 검사합니다. 검토한 artifact와 Release를 재빌드한 정적 파일의 전체 SHA256이 일치해야만 Pages artifact를 생성합니다.
5. GitHub Actions → 해당 Release run의 **Review deployments**에서 소유자가 `github-pages`를 직접 선택하고, 승인 댓글 `Release 승인: <40자 병합 main SHA>`을 입력한 후 승인합니다. 실제 GitHub deployment review history까지 다시 검사하므로 댓글 없이 통과한 run이나 관리자의 bypass도 공개 배포하지 않습니다. 승인은 agent 또는 자동화가 대신 수행하지 않습니다.
6. deployment 성공 후 실제 공개 URL과 파일을 확인합니다. 실패/보류 중에는 기존 공개판을 유지합니다. 임의의 main 커밋, 검토 이후 바뀐 tree, 다른 사람의 승인, 잘못된 SHA, 누락된 artifact, 실패한 최신 검사·환경 설정은 모두 거부합니다.
