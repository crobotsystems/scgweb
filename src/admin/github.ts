// The admin panel has no server: it commits to this repository through GitHub's API,
// using a token that only the editor has. Each commit redeploys the site.
import type { Post, Tour } from "../api";

export const REPO = "crobotsystems/scgweb";
const BRANCH = "main";
const KEY = "scg-gh-token";

let token = "";
try { token = sessionStorage.getItem(KEY) ?? ""; } catch { /* storage blocked */ }

export const hasToken = () => Boolean(token);
export function setToken(value: string) {
  token = value;
  try { value ? sessionStorage.setItem(KEY, value) : sessionStorage.removeItem(KEY); } catch { /* keep in memory */ }
}

export class GitHubError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function gh(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    cache: "no-store",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", ...init.headers },
  });
  if (!res.ok) {
    const msg = res.status === 401 ? "GitHub rejected the token."
      : res.status === 403 ? "This token may not write here. Give it Contents: Read and write on this repository."
      : ((await res.json().catch(() => ({}))) as { message?: string }).message ?? `GitHub error ${res.status}`;
    throw new GitHubError(msg, res.status);
  }
  return res.json();
}

export async function signIn(value: string) {
  setToken(value.trim());
  try {
    const repo = await gh("");
    if (!repo.permissions?.push) throw new GitHubError("This token cannot write to the repository.", 403);
  } catch (e) {
    setToken("");
    throw e;
  }
}

const toBase64 = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

async function put(path: string, content: Uint8Array, message: string, sha?: string) {
  await gh(`/contents/${path}`, { method: "PUT", body: JSON.stringify({ message, content: toBase64(content), sha, branch: BRANCH }) });
}

type Kinds = { posts: Post; tours: Tour };
export type Kind = keyof Kinds;

export async function readList<K extends Kind>(kind: K): Promise<{ items: Kinds[K][]; sha?: string }> {
  const file = await gh(`/contents/public/${kind}.json?ref=${BRANCH}`);
  const encoded: string = file.content || (await gh(`/git/blobs/${file.sha}`)).content; // files over 1 MB
  const bytes = Uint8Array.from(atob(encoded.replace(/\s/g, "")), (c) => c.charCodeAt(0));
  return { items: JSON.parse(new TextDecoder().decode(bytes)), sha: file.sha };
}

/** Applies a change to the newest copy of the file, retrying once if someone else saved in between. */
export async function changeList<K extends Kind>(kind: K, change: (items: Kinds[K][]) => Kinds[K][], message: string) {
  for (let attempt = 0; ; attempt++) {
    const { items, sha } = await readList(kind);
    const next = change(items);
    try {
      await put(`public/${kind}.json`, new TextEncoder().encode(JSON.stringify(next, null, 2) + "\n"), message, sha);
      return next;
    } catch (e) {
      if (attempt || (e as GitHubError).status !== 409) throw e;
    }
  }
}

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export async function upload(file: File) {
  if (!TYPES[file.type]) throw new Error("Upload a JPG, PNG, WebP or GIF");
  if (file.size > 3 * 1024 * 1024) throw new Error("Image must be under 3 MB");
  const path = `public/uploads/${crypto.randomUUID()}.${TYPES[file.type]}`;
  await put(path, new Uint8Array(await file.arrayBuffer()), "Upload image from admin");
  // The raw URL works at once, before the next deployment finishes.
  return `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${path}`;
}
