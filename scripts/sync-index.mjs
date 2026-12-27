import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  BASE_PATH,
  REPO_URL,
  SITE_URL,
  encodeSlugPath,
  extractCategory,
  extractDate,
  extractSummary,
  extractTitle,
  formatDateISO,
  getCategoryLabel,
  getCategoryOrder,
  normalizeSlug,
  normalizeTags,
} from './post-utils.mjs';

const ROOT_DIR = process.cwd();
const POSTS_DIR = path.join(ROOT_DIR, 'posts');
const INDEX_PATH = path.join(ROOT_DIR, 'INDEX.md');
const LIVE_BASE = `${SITE_URL}${BASE_PATH}`;

function walkMarkdownFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdownFiles(fullPath, base));
    } else if (entry.isFile() && /\.(md|mdx)$/i.test(entry.name)) {
      files.push({
        fullPath,
        relativePath: path.relative(base, fullPath).replace(/\\/g, '/'),
      });
    }
  }
  return files;
}

function loadPosts() {
  const files = walkMarkdownFiles(POSTS_DIR);
  const posts = [];

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath, 'utf8');
    const stat = fs.statSync(file.fullPath);
    const { data, content } = matter(raw);

    if (data.draft === true) continue;

    const category = extractCategory(data.category, file.relativePath);
    const title = extractTitle(data.title, content, file.relativePath);
    const date = extractDate(data.date, file.relativePath, stat.mtime);
    const summary = extractSummary(data.summary, content, 90);
    const tags = normalizeTags(data.tags);
    const slug = normalizeSlug(file.relativePath);
    const encodedSlug = encodeSlugPath(slug);
    const repoPath = `posts/${file.relativePath}`;

    posts.push({
      slug,
      title,
      date,
      category,
      summary,
      tags,
      pinned: Boolean(data.pinned),
      repoLink: `./${encodeSlugPath(repoPath)}`,
      liveLink: `${LIVE_BASE}/posts/${encodedSlug}/`,
      githubLink: `${REPO_URL}/blob/main/${encodeSlugPath(repoPath)}`,
    });
  }

  posts.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.title.localeCompare(b.title, 'ko');
  });

  return posts;
}

function escapeMdText(text) {
  return String(text).replace(/[|[\]]/g, '\\$&');
}

function buildIndexMarkdown(posts) {
  const categories = new Map();
  const tagsMap = new Map();

  for (const post of posts) {
    if (!categories.has(post.category)) categories.set(post.category, []);
    categories.get(post.category).push(post);

    for (const tag of post.tags) {
      if (!tagsMap.has(tag)) tagsMap.set(tag, []);
      tagsMap.get(tag).push(post);
    }
  }

  const sortedCategories = [...categories.entries()].sort(
    ([a], [b]) => getCategoryOrder(a) - getCategoryOrder(b) || a.localeCompare(b, 'ko')
  );

  const latestDate = posts[0]?.date ?? formatDateISO(new Date());

  const lines = [
    '# lifelog Index',
    '',
    '> 이 문서는 `scripts/sync-index.mjs`에 의해 자동으로 생성됩니다. 직접 수정하지 마세요.',
    '',
    `- **블로그 보기**: [${LIVE_BASE}/](${LIVE_BASE}/)`,
    `- **총 기록 수**: ${posts.length}개`,
    `- **카테고리**: ${sortedCategories.map(([cat, list]) => `${getCategoryLabel(cat)} (${list.length})`).join(' · ') || '없음'}`,
    `- **최근 기록일**: ${latestDate}`,
    '',
  ];

  const pinned = posts.filter((p) => p.pinned);
  if (pinned.length > 0) {
    lines.push('## 고정된 글', '');
    for (const post of pinned) {
      lines.push(
        `- **[${escapeMdText(post.title)}](${post.repoLink})** · \`${post.date}\` · ${getCategoryLabel(post.category)} ([웹에서 보기](${post.liveLink}))`
      );
    }
    lines.push('');
  }

  lines.push('## 최근 기록', '');
  if (posts.length === 0) {
    lines.push('- 아직 작성된 기록이 없습니다. `posts/` 폴더에 `.md` 파일을 추가해 보세요.', '');
  } else {
    for (const post of posts.slice(0, 15)) {
      const summaryPart = post.summary ? ` — ${post.summary}` : '';
      lines.push(
        `- \`${post.date}\` [${escapeMdText(post.title)}](${post.repoLink}) *(${getCategoryLabel(post.category)})* · [웹](${post.liveLink})${summaryPart}`
      );
    }
    lines.push('');
  }

  lines.push('## 카테고리별 목차', '');
  for (const [cat, list] of sortedCategories) {
    lines.push(`### ${getCategoryLabel(cat)} (${list.length})`, '');
    for (const post of list) {
      const tagPart = post.tags.length > 0 ? ` — ${post.tags.map((t) => `#${t}`).join(' ')}` : '';
      lines.push(`- \`${post.date}\` [${escapeMdText(post.title)}](${post.repoLink}) · [웹](${post.liveLink})${tagPart}`);
    }
    lines.push('');
  }

  if (tagsMap.size > 0) {
    const sortedTags = [...tagsMap.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ko'));
    lines.push('## 태그', '');
    for (const [tag, list] of sortedTags) {
      const links = list.map((p) => `[${escapeMdText(p.title)}](${p.repoLink})`).join(', ');
      lines.push(`- **#${tag}** (${list.length}): ${links}`);
    }
    lines.push('');
  }

  lines.push('---', '');
  lines.push('새 글은 `posts/` (또는 `posts/daily/`, `posts/ai/` 등 하위 폴더)에 마크다운(`.md`) 파일을 넣고 `npm run publish`를 실행하면 자동 갱신·배포됩니다.', '');

  return lines.join('\n');
}

const posts = loadPosts();
const content = buildIndexMarkdown(posts);
const prev = fs.existsSync(INDEX_PATH) ? fs.readFileSync(INDEX_PATH, 'utf8') : null;

if (prev !== content) {
  fs.writeFileSync(INDEX_PATH, content, 'utf8');
  console.log(`[sync-index] INDEX.md updated (${posts.length} posts).`);
} else {
  console.log(`[sync-index] INDEX.md already up to date (${posts.length} posts).`);
}
