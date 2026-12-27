import fs from 'node:fs';
import path from 'node:path';
import type { MarkdownInstance } from 'astro';
import {
  BASE_PATH,
  REPO_URL,
  encodeSlugPath,
  estimateReadingTime,
  extractCategory,
  extractDate,
  extractSummary,
  extractTitle,
  getCategoryLabel,
  getCategoryOrder,
  hasLeadingMatchingH1,
  normalizeSlug,
  normalizeTags,
} from '../../scripts/post-utils.mjs';

export interface PostFrontmatter {
  title?: string;
  date?: string | Date;
  updated?: string | Date;
  category?: string;
  tags?: string[] | string;
  summary?: string;
  draft?: boolean;
  pinned?: boolean;
}

export interface PostEntry {
  slug: string;
  encodedSlug: string;
  url: string;
  repoPath: string;
  githubUrl: string;
  title: string;
  date: string;
  updated?: string;
  category: string;
  categoryLabel: string;
  tags: string[];
  summary: string;
  readingTime: number;
  pinned: boolean;
  hideFirstH1: boolean;
  Content: MarkdownInstance<PostFrontmatter>['Content'];
  headings: ReturnType<MarkdownInstance<PostFrontmatter>['getHeadings']>;
  rawContent: string;
}

export function withBase(pathname: string): string {
  const base = (import.meta.env.BASE_URL || BASE_PATH).replace(/\/$/, '');
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${clean}`;
}

export function formatKoreanDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${y}년 ${Number(m)}월 ${Number(d)}일`;
}

export function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-');
  if (!m || !d) return isoDate;
  return `${m}.${d}`;
}

export function formatYearMonth(isoDate: string): string {
  const [y, m] = isoDate.split('-');
  if (!y || !m) return isoDate;
  return `${y}년 ${Number(m)}월`;
}

export { getCategoryLabel, getCategoryOrder, REPO_URL };

function getFileMtime(globKey: string): Date {
  try {
    const absPath = path.join(process.cwd(), globKey.replace(/^\/+/, ''));
    if (fs.existsSync(absPath)) {
      return fs.statSync(absPath).mtime;
    }
  } catch {
    // Fallback to current time if filesystem metadata isn't available
  }
  return new Date();
}

export function getAllPosts(): PostEntry[] {
  const modules = import.meta.glob<MarkdownInstance<PostFrontmatter>>('/posts/**/*.{md,mdx}', {
    eager: true,
  });

  const posts: PostEntry[] = [];

  for (const [globKey, mod] of Object.entries(modules)) {
    const relativePath = globKey.replace(/^\/+posts\//, '');
    const fileName = relativePath.split('/').pop() ?? '';
    if (fileName.startsWith('.') || fileName.startsWith('_')) continue;

    const fm = mod.frontmatter ?? {};
    if (fm.draft === true) continue;

    const rawBody = typeof mod.rawContent === 'function' ? mod.rawContent() : '';
    const category = extractCategory(fm.category, relativePath);
    const title = extractTitle(fm.title, rawBody, relativePath);
    const fallbackDate = getFileMtime(globKey);
    const date = extractDate(fm.date, relativePath, fallbackDate);
    const updated = fm.updated ? extractDate(fm.updated, '', fallbackDate) : undefined;
    const summary = extractSummary(fm.summary, rawBody);
    const tags = normalizeTags(fm.tags);
    const slug = normalizeSlug(relativePath);
    const encodedSlug = encodeSlugPath(slug);
    const repoPath = `posts/${relativePath}`;
    const headings = typeof mod.getHeadings === 'function' ? mod.getHeadings() : [];

    posts.push({
      slug,
      encodedSlug,
      url: withBase(`/posts/${encodedSlug}/`),
      repoPath,
      githubUrl: `${REPO_URL}/blob/main/${encodeSlugPath(repoPath)}`,
      title,
      date,
      updated: updated && updated !== date ? updated : undefined,
      category,
      categoryLabel: getCategoryLabel(category),
      tags,
      summary,
      readingTime: estimateReadingTime(rawBody),
      pinned: Boolean(fm.pinned),
      hideFirstH1: hasLeadingMatchingH1(rawBody, title),
      Content: mod.Content,
      headings,
      rawContent: rawBody,
    });
  }

  posts.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.title.localeCompare(b.title, 'ko');
  });

  return posts;
}

export function getCategorySummary(posts: PostEntry[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ key, label: getCategoryLabel(key), count }))
    .sort((a, b) => getCategoryOrder(a.key) - getCategoryOrder(b.key) || a.label.localeCompare(b.label, 'ko'));
}

export function getTagSummary(posts: PostEntry[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'));
}
