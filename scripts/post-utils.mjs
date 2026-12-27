export const REPO_URL = 'https://github.com/genelix/log';
export const SITE_URL = 'https://genelix.github.io';
export const BASE_PATH = '/log';

export const CATEGORY_META = {
  daily: { label: '일상', order: 1 },
  ai: { label: 'AI 정리', order: 2 },
  essay: { label: '생각', order: 3 },
  note: { label: '메모', order: 4 },
  dev: { label: '개발·도구', order: 5 },
};

export function getCategoryLabel(category) {
  return CATEGORY_META[category]?.label ?? category;
}

export function getCategoryOrder(category) {
  return CATEGORY_META[category]?.order ?? 99;
}

/**
 * Convert a relative path under `posts/` (e.g. `daily/2026-12-27-hello.md`)
 * into a clean URL slug without `.md`.
 */
export function normalizeSlug(relativePath) {
  const withoutExt = relativePath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/^posts\//, '')
    .replace(/\.(md|mdx)$/i, '');

  return withoutExt
    .split('/')
    .map((segment) =>
      segment
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[?#%[\]<>:"|?*]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    )
    .filter(Boolean)
    .join('/');
}

/**
 * Extract category from frontmatter or subfolder name inside `posts/`.
 */
export function extractCategory(frontmatterCategory, relativePath) {
  if (typeof frontmatterCategory === 'string' && frontmatterCategory.trim()) {
    return frontmatterCategory.trim().toLowerCase();
  }
  const clean = relativePath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/^posts\//, '');
  const parts = clean.split('/');
  if (parts.length > 1 && parts[0].trim()) {
    return parts[0].trim().toLowerCase();
  }
  return 'note';
}

/**
 * Extract post title from frontmatter, first `# H1` heading, or filename.
 */
export function extractTitle(frontmatterTitle, rawBody, relativePath) {
  if (typeof frontmatterTitle === 'string' && frontmatterTitle.trim()) {
    return frontmatterTitle.trim();
  }

  if (typeof rawBody === 'string') {
    const h1Match = rawBody.match(/^#\s+(.+?)\s*#*$/m);
    if (h1Match && h1Match[1].trim()) {
      return h1Match[1].trim();
    }
  }

  const baseName = relativePath
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    ?.replace(/\.(md|mdx)$/i, '') ?? '제목 없음';

  return baseName
    .replace(/^\d{4}-\d{2}-\d{2}[-_ ]?/, '')
    .replace(/[-_]+/g, ' ')
    .trim() || baseName;
}

/**
 * Format a Date object into `YYYY-MM-DD` using local time.
 */
export function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Extract date string (`YYYY-MM-DD`) from frontmatter, filename, or fallback Date.
 */
export function extractDate(frontmatterDate, relativePath, fallbackDate = new Date()) {
  if (frontmatterDate) {
    if (frontmatterDate instanceof Date && !Number.isNaN(frontmatterDate.getTime())) {
      return formatDateISO(frontmatterDate);
    }
    const str = String(frontmatterDate).trim();
    const match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) {
      return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    }
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return formatDateISO(parsed);
    }
  }

  const fileMatch = relativePath.match(/(?:^|\/)(\d{4})-(\d{2})-(\d{2})(?:[-_ ]|\.|$)/);
  if (fileMatch) {
    return `${fileMatch[1]}-${fileMatch[2]}-${fileMatch[3]}`;
  }

  return formatDateISO(fallbackDate);
}

/**
 * Normalize tags from frontmatter (array or comma-separated string).
 */
export function normalizeTags(tags) {
  if (!tags) return [];
  const raw = Array.isArray(tags) ? tags : String(tags).split(',');
  return Array.from(
    new Set(
      raw
        .map((t) => String(t).trim().replace(/^#/, ''))
        .filter(Boolean)
    )
  );
}

/**
 * Strip markdown syntax to produce a concise plain-text summary.
 */
export function extractSummary(frontmatterSummary, rawBody, maxLength = 135) {
  if (typeof frontmatterSummary === 'string' && frontmatterSummary.trim()) {
    return frontmatterSummary.trim();
  }
  if (typeof rawBody !== 'string') return '';

  const withoutCode = rawBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, (m) => m.slice(1, -1));

  const allLines = withoutCode.split(/\r?\n/);
  const paragraphs = [];
  let current = [];

  for (const rawLine of allLines) {
    const line = rawLine.trim();
    const isMetaOrBlock =
      !line ||
      line.startsWith('#') ||
      line.startsWith('---') ||
      line.startsWith('***') ||
      line.startsWith('|') ||
      line.startsWith('![') ||
      line.startsWith('>') ||
      /^[-*+]\s+/.test(line) ||
      /^\d+\.\s+/.test(line);

    if (isMetaOrBlock) {
      if (current.length > 0) {
        paragraphs.push(current.join(' '));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) paragraphs.push(current.join(' '));

  let source = paragraphs[0] ?? '';
  if (!source) {
    const fallbackLines = allLines
      .map((line) => line.trim())
      .filter(
        (line) =>
          line &&
          !line.startsWith('#') &&
          !line.startsWith('---') &&
          !line.startsWith('***') &&
          !line.startsWith('|') &&
          !line.startsWith('![') &&
          !line.startsWith('>')
      );
    source = fallbackLines.slice(0, 2).join(' ');
  }

  if (!source) return '';

  const text = source
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`]+/g, '')
    .replace(/^[-*+]\s+(\[[ xX]\]\s+)?/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

/**
 * Remove duplicate leading H1 if it matches the post title, so the article view
 * doesn't render the same title twice.
 */
export function hasLeadingMatchingH1(rawBody, title) {
  if (typeof rawBody !== 'string') return false;
  const firstNonEmpty = rawBody
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);
  if (!firstNonEmpty) return false;
  const match = firstNonEmpty.match(/^#\s+(.+?)\s*#*$/);
  return Boolean(match && match[1].trim() === title.trim());
}

/**
 * Rough reading time estimate suited for mixed Korean/English markdown.
 */
export function estimateReadingTime(rawBody) {
  if (typeof rawBody !== 'string') return 1;
  const plain = rawBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_~>`|[\]()]/g, ' ')
    .trim();

  const koreanChars = (plain.match(/[가-힣]/g) || []).length;
  const latinWords = (plain.replace(/[가-힣]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  const minutes = koreanChars / 450 + latinWords / 200;
  return Math.max(1, Math.round(minutes));
}

/**
 * Encode each segment of a slug for safe href usage while preserving slashes.
 */
export function encodeSlugPath(slug) {
  return slug
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}
