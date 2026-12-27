# lifelog

일상의 기록과 AI와 함께 정리한 생각을 `posts/` 폴더에 마크다운(`.md`)으로 남기면, 자동으로 목차(`INDEX.md`)와 웹 블로그([https://genelix.github.io/log/](https://genelix.github.io/log/))로 정리·배포되는 개인 로그입니다.

- **블로그 주소**: https://genelix.github.io/log/
- **자동 목차 문서**: [INDEX.md](./INDEX.md)
- **RSS 피드**: https://genelix.github.io/log/rss.xml

---

## 빠른 사용법

### 1. 글 쓰기
`posts/` 폴더 아래에 `.md` 파일만 저장하면 됩니다. 하위 폴더 이름이 자동으로 카테고리가 됩니다.

| 폴더 | 카테고리 표시 | 용도 |
| :--- | :--- | :--- |
| `posts/daily/` | 일상 | 하루의 메모, 다녀온 곳, 짧은 기록 |
| `posts/ai/` | AI 정리 | AI와 대화하며 정리한 생각·리서치 |
| `posts/essay/` | 생각 | 조금 길게 풀어쓴 에세이·회고 |
| `posts/dev/` | 개발·도구 | 기술 메모, 설정 기록 |
| `posts/` (바로 아래) | 메모 | 분류하지 않은 빠른 메모 |

원하는 이름의 폴더(예: `posts/book/`)를 새로 만들어도 자동으로 카테고리로 추가됩니다.

### 2. 한 번에 GitHub에 올리고 블로깅하기
```bash
npm run publish
```
또는 커밋 메시지를 직접 적고 싶을 때:
```bash
npm run publish -- "오늘의 산책 기록"
```

실행하면 다음 작업이 순서대로 진행됩니다.
1. `INDEX.md` 자동 갱신 (GitHub에서도 바로 클릭 가능한 링크 목차)
2. 변경 파일 `git add` & `git commit`
3. `git push origin main`
4. GitHub Actions가 자동으로 사이트를 빌드하고 **GitHub Pages**에 배포

---

## 글 형식 (Frontmatter는 전부 선택사항!)

### 방법 A: 아무 메타데이터 없이 그냥 쓰기
AI가 정리해 준 마크다운을 그대로 저장해도 됩니다. 파일명에 `YYYY-MM-DD-`가 있으면 날짜로, 첫 `# 제목`이 제목으로, 첫 문단이 요약으로 자동 추출됩니다.

```markdown
# 오늘 정리한 생각

여기에 바로 본문을 쓰면 됩니다.
```

### 방법 B: Frontmatter로 세밀하게 지정하기
```markdown
---
title: 글 제목
date: 2026-12-27
category: ai
tags: [생각정리, 회고]
summary: 목록에 보일 한 줄 요약
pinned: false
draft: false
---

본문 내용...
```

- `draft: true`로 두면 GitHub에는 보관하되 블로그와 `INDEX.md`에서는 숨깁니다.
- `pinned: true`로 두면 메인 페이지 상단 **고정된 글** 영역에 표시됩니다.

---

## 로컬 미리보기 & 기타 명령어

```bash
npm run dev      # INDEX.md 갱신 후 로컬 개발 서버 실행
npm run sync     # INDEX.md만 다시 생성
npm run build    # INDEX.md 갱신 + 정적 사이트 빌드 확인 (dist/)
npm run preview  # 빌드된 dist/ 미리보기
```

## 최초 1회 GitHub Pages 설정

GitHub 저장소 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택해 주세요. 이후에는 `main` 브랜치에 push할 때마다 자동으로 배포됩니다.

## (선택) 이미지를 넣고 싶을 때
`public/images/example.png`에 파일을 두고 마크다운에서 아래와 같이 참조합니다.
```markdown
![설명](/log/images/example.png)
```
