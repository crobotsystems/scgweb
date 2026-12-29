import { useEffect, useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { CATEGORIES, day, useApi, type Post } from "../api";
import { PostCard } from "./Cards";
import { NotFound } from "./Other";

export function Html({ html }: { html: string }) {
  const safe = useMemo(() => DOMPurify.sanitize(html, { ADD_TAGS: ["iframe"], ADD_ATTR: ["allowfullscreen", "frameborder"],
    FORBID_TAGS: ["style", "form"] }), [html]);
  return <div className="prose" dangerouslySetInnerHTML={{ __html: safe }} />;
}
// Only well-known video and map embeds survive sanitising.
DOMPurify.addHook("uponSanitizeElement", (node, data) => {
  if (data.tagName !== "iframe") return;
  const src = (node as Element).getAttribute("src") ?? "";
  if (!/^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|www\.google\.com\/maps\/embed|player\.vimeo\.com\/)/.test(src)) node.parentNode?.removeChild(node);
});

export function Articles() {
  const { category, page: pageParam } = useParams();
  const [query, setQuery] = useSearchParams();
  const q = query.get("q") ?? "";
  const page = Number(pageParam ?? query.get("page") ?? 1);
  const params = new URLSearchParams({ page: String(page), ...(category && { category }), ...(q && { q }) });
  const { data, error } = useApi<{ posts: Post[]; pages: number }>(`/posts?${params}`);
  const pageLink = (n: number) => (category || q ? `?${new URLSearchParams({ ...(q && { q }), page: String(n) })}` : `/articles/page/${n}/`);

  return (
    <section className="wrap page">
      <h1>{q ? `Search: ${q}` : category ? CATEGORIES[category] ?? category : "Guide to Split"}</h1>
      {error && <p className="error">{error.message}</p>}
      {data && !data.posts.length && <p>No articles here yet.</p>}
      <div className="grid">{data?.posts.map((p) => <PostCard key={p.slug} p={p} />)}</div>
      {data && data.pages > 1 && (
        <nav className="pager">
          {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) =>
            category || q
              ? <button key={n} disabled={n === page} onClick={() => setQuery({ ...(q && { q }), page: String(n) })}>{n}</button>
              : <Link key={n} to={pageLink(n)} aria-current={n === page ? "page" : undefined}>{n}</Link>)}
        </nav>
      )}
    </section>
  );
}

export function Article() {
  const { slug = "" } = useParams();
  const { data: post, error } = useApi<Post>(`/posts/${encodeURIComponent(slug)}`);
  useEffect(() => { if (post) document.title = `${post.title} | Split City Guide`; }, [post]);
  if (error) return error.status === 404 ? <NotFound /> : <p className="wrap page error">{error.message}</p>;
  if (!post) return <p className="wrap page">Loading…</p>;
  return (
    <article className="wrap page narrow">
      <small><Link to={`/category/${post.category}/`}>{CATEGORIES[post.category] ?? post.category}</Link> · {day(post.published_at)}</small>
      <h1>{post.title}</h1>
      {post.cover && !post.content.includes(post.cover) && <img className="cover" src={post.cover} alt="" />}
      <Html html={post.content} />
    </article>
  );
}
