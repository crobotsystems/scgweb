import { useEffect, useState } from "react";

export type Post = { id: number; slug: string; title: string; excerpt: string; content: string; cover: string; category: string; status: string; published_at: string };
export type Tour = { id: number; slug: string; title: string; category: string; summary: string; content: string; cover: string; price_cents: number; duration: string; max_guests: number; departure: string; times: string; status: string; payment_link: string };

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// No backend on GitHub Pages: tours ship with the app, articles come live from WordPress' public REST API.
const WP = "https://splitcityguide.net/wp-json/wp/v2";

const plain = (html: string) => new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() ?? "";

function toPost(p: any): Post {
  return {
    id: p.id, slug: decodeURIComponent(p.slug), status: "published",
    title: plain(p.title.rendered), excerpt: plain(p.excerpt?.rendered ?? ""), content: p.content?.rendered ?? "",
    cover: p._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? "",
    category: p._embedded?.["wp:term"]?.[0]?.[0]?.slug ?? "local",
    published_at: `${p.date_gmt}Z`,
  };
}

async function wp(path: string) {
  const res = await fetch(`${WP}${path}`).catch(() => null);
  if (!res?.ok) throw new ApiError("Articles could not be loaded right now.", res?.status ?? 0);
  return { data: (await res.json()) as any[], pages: Number(res.headers.get("x-wp-totalpages") ?? 1) };
}

let wpCache: Promise<Post[]> | undefined;
export function wordpressPosts(): Promise<Post[]> {
  wpCache ??= (async () => {
    const all: Post[] = [];
    for (let page = 1, pages = 1; page <= pages && page <= 5; page++) {
      const r = await wp(`/posts?_embed=1&per_page=100&page=${page}`);
      pages = r.pages;
      all.push(...r.data.map(toPost));
    }
    return all;
  })();
  wpCache.catch(() => { wpCache = undefined; }); // retry next time
  return wpCache;
}

/** Posts written in /admin, stored in the repository and published with the site. */
async function repoPosts(): Promise<Post[]> {
  const res = await fetch(`${DATA}posts.json`, { cache: "no-cache" }).catch(() => null);
  return res?.ok ? res.json() : [];
}

// Where admin-edited data is read from. Hosts other than GitHub Pages set this to the repository's raw URL.
const DATA = import.meta.env.VITE_DATA_URL || import.meta.env.BASE_URL;

export async function repoTours(): Promise<Tour[]> {
  const res = await fetch(`${DATA}tours.json`, { cache: "no-cache" }).catch(() => null);
  if (!res?.ok) throw new ApiError("Tours could not be loaded right now.", res?.status ?? 0);
  return res.json();
}

/** A repository post replaces the WordPress post with the same slug; a draft hides it. */
async function allPosts() {
  const [local, remote] = await Promise.allSettled([repoPosts(), wordpressPosts()]);
  const mine = local.status === "fulfilled" ? local.value : [];
  if (remote.status === "rejected" && !mine.length) throw remote.reason;
  const slugs = new Set(mine.map((p) => p.slug));
  const theirs = remote.status === "fulfilled" ? remote.value.filter((p) => !slugs.has(p.slug)) : [];
  return [...mine, ...theirs]
    .filter((p) => p.status === "published" && new Date(p.published_at) <= new Date())
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
}

export async function api<T>(path: string): Promise<T> {
  const url = new URL(path, "http://local");
  if (url.pathname === "/tours") return (await repoTours()).filter((t) => t.status === "published") as T;
  const posts = await allPosts();

  const slug = url.pathname.match(/^\/posts\/(.+)$/)?.[1];
  if (slug) {
    const post = posts.find((p) => p.slug === decodeURIComponent(slug));
    if (!post) throw new ApiError("Not found", 404);
    return post as T;
  }

  const q = url.searchParams;
  const category = q.get("category");
  const needle = (q.get("q") ?? "").toLowerCase();
  const limit = Number(q.get("limit") ?? 9);
  const page = Number(q.get("page") ?? 1);
  const found = posts.filter((p) =>
    (!category || p.category === category) && (!needle || `${p.title} ${p.content}`.toLowerCase().includes(needle)));
  return { posts: found.slice((page - 1) * limit, page * limit), pages: Math.max(1, Math.ceil(found.length / limit)) } as T;
}

export function useApi<T>(path: string) {
  const [state, set] = useState<{ data?: T; error?: ApiError; path?: string }>({});
  useEffect(() => {
    let live = true;
    api<T>(path).then((data) => live && set({ data, path }), (error) => live && set({ error, path }));
    return () => { live = false; };
  }, [path]);
  return state.path === path ? state : {};
}

export const euro = (cents: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Zagreb" });

export const CATEGORIES: Record<string, string> = { experiences: "Experiences", foodculture: "Food & Culture", history: "History", local: "Local" };
export const TOUR_CATEGORIES: Record<string, string> = { "sea-tours": "Sea Tours", "land-tours": "Land Tours", "unique-tours": "Unique Tours" };
export const tourCategory = (slug: string) => slug.replace("-tours", "");
