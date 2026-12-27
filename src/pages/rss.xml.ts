import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAllPosts } from '../lib/posts';

export function GET(context: APIContext) {
  const posts = getAllPosts();
  return rss({
    title: 'lifelog',
    description: '일상의 기록과 AI로 정리한 생각을 모아두는 개인 로그',
    site: new URL(import.meta.env.BASE_URL, context.site).toString(),
    items: posts.map((post) => ({
      title: post.title,
      pubDate: new Date(`${post.date}T00:00:00+09:00`),
      description: post.summary,
      link: post.url,
      categories: Array.from(new Set([post.categoryLabel, ...post.tags])),
    })),
    customData: '<language>ko</language>',
  });
}
