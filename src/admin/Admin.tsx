import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES, day, wordpressPosts, type Post } from "../api";
import { Tours } from "./Tours";
import Editor from "./Editor";
import { changeList, hasToken, readList, REPO, setToken, signIn, upload, GitHubError } from "./github";

const RESERVED = new Set(["admin", "articles", "experiences", "contact", "tour", "category", "travel-category", "search", "wishlist", "assets", "uploads"]);
export const slugify = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toLocalInput = (iso: string) => new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const blank = (): Post => ({ id: -Date.now(), slug: "", title: "", excerpt: "", content: "", cover: "", category: "local", status: "draft", published_at: "" });

function Login({ done }: { done: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="login" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setError("");
      try { await signIn(String(new FormData(e.currentTarget).get("token"))); done(); }
      catch (err) { setError((err as Error).message); }
      setBusy(false);
    }}>
      <h1>Admin</h1>
      <p>Sign in with a GitHub <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>:
        repository access <strong>only {REPO}</strong>, permission <strong>Contents: Read and write</strong>.</p>
      <label>Token<input type="password" name="token" autoComplete="off" required /></label>
      <button className="btn" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
      {error && <p className="error" role="alert">{error}</p>}
      <small>The token stays in this browser tab and is sent only to GitHub.</small>
      <Link to="/">Back to the site</Link>
    </form>
  );
}

function Form({ initial, onSaved, close }: { initial: Post; onSaved: (all: Post[]) => void; close: () => void }) {
  const [post, setPost] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Post, v: string) => setPost((p) => ({ ...p, [k]: v }));

  async function save(e: FormEvent) {
    e.preventDefault();
    const slug = slugify(post.slug || post.title);
    if (!slug || RESERVED.has(slug)) return setMessage("Choose a different URL slug.");
    const next = { ...post, slug, published_at: post.published_at || new Date().toISOString() };
    setBusy(true); setMessage("");
    try {
      const all = await changeList("posts", (posts) => {
        if (posts.some((p) => p.slug === slug && p.id !== next.id)) throw new Error("That URL slug is already used.");
        return posts.some((p) => p.id === next.id) ? posts.map((p) => (p.id === next.id ? next : p)) : [next, ...posts];
      }, `${next.status === "published" ? "Publish" : "Save draft"}: ${next.title}`);
      setPost(next); onSaved(all);
      setMessage("Saved. The public site updates in about a minute.");
    } catch (err) {
      setMessage((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save}>
      <div className="head">
        <button type="button" className="link" onClick={close}>← All posts</button>
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </div>
      {message && <p role="status" className={message.startsWith("Saved") ? "ok" : "error"}>{message}</p>}
      <label className="field"><span>Title</span><input value={post.title} onChange={(e) => set("title", e.target.value)} required /></label>
      <label className="field"><span>URL slug (made from the title if empty)</span><input value={post.slug} onChange={(e) => set("slug", e.target.value)} /></label>
      <div className="row">
        <label className="field"><span>Status</span><select value={post.status} onChange={(e) => set("status", e.target.value)}>
          <option value="draft">Draft (hidden)</option><option value="published">Published</option></select></label>
        <label className="field"><span>Category</span><select value={post.category} onChange={(e) => set("category", e.target.value)}>
          {Object.entries({ ...CATEGORIES, [post.category]: CATEGORIES[post.category] ?? post.category }).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
        <label className="field"><span>Publish date (empty = now)</span><input type="datetime-local" value={post.published_at ? toLocalInput(post.published_at) : ""}
          onChange={(e) => set("published_at", e.target.value ? new Date(e.target.value).toISOString() : "")} /></label>
      </div>
      <label className="field"><span>Excerpt</span><textarea rows={2} value={post.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></label>
      <div className="field"><span>Cover image</span>
        {post.cover && <img className="thumb" src={post.cover} alt="" />}
        <input type="file" accept="image/*" onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file).then((url) => set("cover", url), (err) => setMessage(err.message));
        }} />
        <input value={post.cover} placeholder="or image URL" aria-label="Cover image URL" onChange={(e) => set("cover", e.target.value)} />
      </div>
      <Editor value={post.content} onChange={(v) => set("content", v)} />
    </form>
  );
}

function Posts({ signOut }: { signOut: () => void }) {
  const [mine, setMine] = useState<Post[]>();
  const [theirs, setTheirs] = useState<Post[]>([]);
  const [editing, setEditing] = useState<Post | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<"posts" | "tours">("posts");

  useEffect(() => {
    readList("posts").then((r) => setMine(r.items), (e: GitHubError) => (e.status === 401 ? signOut() : setError(e.message)));
    wordpressPosts().then(setTheirs, () => setError("WordPress posts could not be loaded; only posts from this panel are listed."));
  }, []);

  const rows = [
    ...(mine ?? []).map((p) => ({ post: p, local: true })),
    ...theirs.filter((p) => !mine?.some((m) => m.slug === p.slug)).map((p) => ({ post: p, local: false })),
  ].filter((r) => r.post.title.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => Date.parse(b.post.published_at) - Date.parse(a.post.published_at));

  return (
    <div className="admin">
      <aside>
        <strong>Split City Guide</strong>
        <button className={tab === "posts" ? "link current" : "link"} onClick={() => setTab("posts")}>Posts</button>
        <button className={tab === "tours" ? "link current" : "link"} onClick={() => setTab("tours")}>Tours</button>
        <Link to="/" target="_blank">View site</Link>
        <a href={`https://github.com/${REPO}/actions`} target="_blank" rel="noopener">Deployments</a>
        <button className="link" onClick={signOut}>Sign out</button>
      </aside>
      <div className="panel">
        {error && <p className="error">{error}</p>}
        {tab === "tours" ? <Tours signOut={signOut} /> : editing ? <Form key={editing.id} initial={editing} onSaved={setMine} close={() => setEditing(null)} /> : (
          <>
            <div className="head"><h1>Posts</h1><button className="btn" onClick={() => setEditing(blank())}>New post</button></div>
            <input type="search" placeholder="Filter by title" aria-label="Filter by title" value={filter} onChange={(e) => setFilter(e.target.value)} />
            {!mine && !error && <p>Loading…</p>}
            <table className="list"><tbody>
              {mine && rows.map(({ post, local }) => (
                <tr key={post.slug}>
                  <td><button className="link" onClick={() => setEditing(post)}>{post.title}</button></td>
                  <td>{day(post.published_at)}</td>
                  <td><span className={`badge ${local ? post.status : ""}`}>{local ? post.status : "WordPress"}</span></td>
                  <td className="acts"><button className="link" onClick={() => setEditing(post)}>Edit</button>{local && <button className="link" onClick={() => {
                    if (!window.confirm(`Delete "${post.title}"? If WordPress has a post with this address, that one will show again. Use Draft to hide it instead.`)) return;
                    changeList("posts", (all) => all.filter((p) => p.id !== post.id), `Delete: ${post.title}`).then(setMine, (e) => setError(e.message));
                  }}>Delete</button>}</td>
                </tr>
              ))}
            </tbody></table>
            <p><small>Editing a WordPress post saves a copy here that replaces it on this site. WordPress itself is not changed. Drafts are hidden on the site but visible in the public repository.</small></p>
          </>
        )}
      </div>
    </div>
  );
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState(hasToken);
  useEffect(() => { document.title = "Admin | Split City Guide"; }, []);
  return signedIn
    ? <Posts signOut={() => { setToken(""); setSignedIn(false); }} />
    : <Login done={() => setSignedIn(true)} />;
}
