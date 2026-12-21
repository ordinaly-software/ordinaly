import { client } from "@/lib/sanity";
import {
  blogSearchIndex,
  newsSearchIndex,
  paginatedNewsPosts,
  paginatedNewsPostsAsc,
  paginatedPosts,
  paginatedPostsAsc,
  postsByIds,
} from "@/lib/queries";
import type { BlogPost } from "@/components/blog/types";

type Params = { q: string; cat: string | null; order: "asc" | "desc"; offset: number; end: number };
type FetchOptions = { next: { revalidate?: number; tags: string[] } };

// Lowercased words without accents. U+0303 is kept so that "año" does not match "ano".
const words = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u0302\u0304-\u036f]/g, "")
    .normalize("NFC")
    .match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * One page of the blog or news listing. GROQ `match` cannot ignore accents, so
 * text searches are filtered here; every word of `q` must appear in the post.
 */
export async function fetchPostPage(
  type: "blog" | "news",
  { q, cat, order, offset, end }: Params,
  options: FetchOptions,
): Promise<{ items: BlogPost[]; total: number }> {
  const news = type === "news";
  const terms = words(q);

  if (terms.length === 0) {
    const query =
      order === "asc"
        ? news ? paginatedNewsPostsAsc : paginatedPostsAsc
        : news ? paginatedNewsPosts : paginatedPosts;
    return client.fetch(query, { cat, offset, end }, options);
  }

  const index = await client.fetch<{ _id: string; text: (string | null)[] }[]>(
    news ? newsSearchIndex : blogSearchIndex,
    { cat },
    options,
  );
  const ids = index
    .filter(({ text }) => {
      const found = new Set(words(text.join(" ")));
      return terms.every((term) => found.has(term));
    })
    .map(({ _id }) => _id);
  if (order === "asc") ids.reverse();

  const pageIds = ids.slice(offset, end);
  const posts = await client.fetch<(BlogPost & { _id: string })[]>(postsByIds, { ids: pageIds }, options);
  const byId = new Map(posts.map((post) => [post._id, post]));
  return { items: pageIds.flatMap((id) => byId.get(id) ?? []), total: ids.length };
}
