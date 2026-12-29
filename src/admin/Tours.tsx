import { useEffect, useState, type FormEvent } from "react";
import { euro, TOUR_CATEGORIES, tourCategory, type Tour } from "../api";
import { slugify } from "./Admin";
import Editor from "./Editor";
import { changeList, readList, upload, type GitHubError } from "./github";

const blank = (): Tour => ({ id: -Date.now(), slug: "", title: "", category: "sea", summary: "", content: "", cover: "",
  price_cents: 5000, duration: "", max_guests: 10, departure: "", times: "09:00", status: "draft", payment_link: "" });

function TourForm({ initial, onSaved, close }: { initial: Tour; onSaved: (all: Tour[]) => void; close: () => void }) {
  const [tour, setTour] = useState(initial);
  const [price, setPrice] = useState(String(initial.price_cents / 100));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Tour>(k: K, v: Tour[K]) => setTour((t) => ({ ...t, [k]: v }));
  const text = (k: "title" | "slug" | "duration" | "departure" | "times" | "summary" | "payment_link", label: string, required = false) => (
    <label className="field"><span>{label}</span><input value={tour[k]} required={required} onChange={(e) => set(k, e.target.value)} /></label>
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    const times = tour.times.split(",").map((t) => t.trim()).filter(Boolean);
    const next = { ...tour, slug: slugify(tour.slug || tour.title), times: times.join(","), price_cents: Math.round(Number(price) * 100),
      payment_link: tour.payment_link.trim() };
    if (!next.slug) return setMessage("Add a title or URL slug.");
    if (!(next.price_cents > 0)) return setMessage("Enter a price above zero.");
    if (!Number.isInteger(next.max_guests) || next.max_guests < 1) return setMessage("Seats must be a whole number, 1 or more.");
    if (!times.length || times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return setMessage("Times must look like 09:30,14:30.");
    if (next.payment_link && !next.payment_link.startsWith("https://")) return setMessage("The payment link must start with https://");
    setBusy(true); setMessage("");
    try {
      const all = await changeList("tours", (tours) => {
        if (tours.some((t) => t.slug === next.slug && t.id !== next.id)) throw new Error("That URL slug is already used.");
        return tours.some((t) => t.id === next.id) ? tours.map((t) => (t.id === next.id ? next : t)) : [...tours, next];
      }, `${next.status === "published" ? "Publish" : "Save draft"} tour: ${next.title}`);
      setTour(next); onSaved(all);
      setMessage("Saved. The public site updates in about a minute.");
    } catch (err) {
      setMessage((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={save}>
      <div className="head">
        <button type="button" className="link" onClick={close}>← All tours</button>
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </div>
      {message && <p role="status" className={message.startsWith("Saved") ? "ok" : "error"}>{message}</p>}
      {text("title", "Title", true)}
      {text("slug", "URL slug (made from the title if empty)")}
      <div className="row">
        <label className="field"><span>Status</span><select value={tour.status} onChange={(e) => set("status", e.target.value)}>
          <option value="draft">Draft (hidden)</option><option value="published">Published</option></select></label>
        <label className="field"><span>Category</span><select value={tour.category} onChange={(e) => set("category", e.target.value)}>
          {Object.entries(TOUR_CATEGORIES).map(([s, n]) => <option key={s} value={tourCategory(s)}>{n}</option>)}</select></label>
        <label className="field"><span>Price per person (€)</span><input type="number" inputMode="decimal" min="0.01" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label className="field"><span>Seats per departure</span><input type="number" inputMode="numeric" min={1} required value={tour.max_guests || ""} onChange={(e) => set("max_guests", Number(e.target.value))} /></label>
        {text("duration", "Duration")}
        {text("times", "Departure times (09:30,14:30)", true)}
      </div>
      {text("departure", "Meeting point")}
      {text("summary", "Short summary")}
      {text("payment_link", "Stripe Payment Link (optional)")}
      <div className="field"><span>Cover image</span>
        {tour.cover && <img className="thumb" src={tour.cover} alt="" />}
        <input type="file" accept="image/*" onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file).then((url) => set("cover", url), (err) => setMessage(err.message));
        }} />
        <input value={tour.cover} placeholder="or image URL" aria-label="Cover image URL" onChange={(e) => set("cover", e.target.value)} />
      </div>
      <Editor value={tour.content} onChange={(v) => set("content", v)} />
    </form>
  );
}

export function Tours({ signOut }: { signOut: () => void }) {
  const [tours, setTours] = useState<Tour[]>();
  const [editing, setEditing] = useState<Tour | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    readList("tours").then((r) => setTours(r.items), (e: GitHubError) => (e.status === 401 ? signOut() : setError(e.message)));
  }, []);

  if (editing) return <TourForm key={editing.id} initial={editing} onSaved={setTours} close={() => setEditing(null)} />;
  return (
    <>
      <div className="head"><h1>Tours</h1><button className="btn" onClick={() => setEditing(blank())}>New tour</button></div>
      {error && <p className="error">{error}</p>}
      {!tours && !error && <p>Loading…</p>}
      <table className="list"><tbody>
        {tours?.map((t) => (
          <tr key={t.id}>
            <td><button className="link" onClick={() => setEditing(t)}>{t.title}</button></td>
            <td>{euro(t.price_cents)}</td>
            <td><span className={`badge ${t.status}`}>{t.status}</span></td>
            <td className="acts">
              <button className="link" onClick={() => setEditing(t)}>Edit</button>
              <button className="link" onClick={() => {
                if (!window.confirm(`Delete the tour "${t.title}"?`)) return;
                changeList("tours", (all) => all.filter((x) => x.id !== t.id), `Delete tour: ${t.title}`).then(setTours, (e) => setError(e.message));
              }}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody></table>
    </>
  );
}
