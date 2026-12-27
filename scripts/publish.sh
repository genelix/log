#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "▶ INDEX.md 갱신 중..."
node scripts/sync-index.mjs

if [[ -z "$(git status --porcelain)" ]]; then
  echo "✓ 변경된 내용이 없습니다."
  exit 0
fi

git add -A

if [[ $# -ge 1 && -n "$1" ]]; then
  MSG="$*"
else
  ADDED=$(git -c core.quotepath=false diff --cached --name-only --diff-filter=A -- 'posts/*.md' 'posts/**/*.md' | head -n 1 || true)
  TODAY=$(date '+%Y-%m-%d %H:%M')
  if [[ -n "$ADDED" ]]; then
    NAME=$(basename "$ADDED" .md)
    MSG="log: ${NAME} (${TODAY})"
  else
    MSG="log: update ${TODAY}"
  fi
fi

git commit -m "$MSG"
echo "▶ GitHub으로 푸시 중..."
git push origin main
echo "✓ 완료! 약 1분 뒤 https://genelix.github.io/log/ 에 자동 반영됩니다."
