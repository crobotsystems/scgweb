import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { euro, TOUR_CATEGORIES, tourCategory, useApi, type Tour } from "../api";
import { TourCard } from "./Cards";
import { Html } from "./Guide";
import { NotFound } from "./Other";

const KEY = "scg-wishlist";
function readList(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
function useWishlist() {
  const [list, set] = useState(readList);
  const toggle = (slug: string) => {
    const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
    set(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };
  return { list, toggle };
}

export function Experiences() {
  const { category } = useParams();
  const { data, error } = useApi<Tour[]>("/tours");
  const shown = data?.filter((t) => !category || t.category === tourCategory(category));
  return (
    <section className="wrap page">
      <h1>{category ? TOUR_CATEGORIES[category] ?? "Experiences" : "Experiences"}</h1>
      <p className="chips"><Link to="/experiences/">All</Link>{Object.entries(TOUR_CATEGORIES).map(([s, n]) => <Link key={s} to={`/travel-category/${s}/`}>{n}</Link>)}</p>
      {error && <p className="error">{error.message}</p>}
      {shown && !shown.length && <p>No tours in this category yet. <Link to="/contact/">Ask us for a custom itinerary.</Link></p>}
      <div className="grid">{shown?.map((t) => <TourCard key={t.id} t={t} />)}</div>
    </section>
  );
}

export function Wishlist() {
  const { data } = useApi<Tour[]>("/tours");
  const { list } = useWishlist();
  const shown = data?.filter((t) => list.includes(t.slug));
  return (
    <section className="wrap page">
      <h1>Wishlist</h1>
      {shown && !shown.length && <p>Nothing saved yet. <Link to="/experiences/">Browse experiences.</Link></p>}
      <div className="grid">{shown?.map((t) => <TourCard key={t.id} t={t} />)}</div>
    </section>
  );
}

function BookingForm({ tour }: { tour: Tour }) {
  const times = tour.times.split(",");
  const [guests, setGuests] = useState(2);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Zagreb" });

  function book(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `Tour: ${tour.title}\nDate: ${f.get("date")}\nDeparture: ${f.get("time")}\nGuests: ${guests}`;
    window.location.href = `mailto:info@splitcityguide.net?subject=${encodeURIComponent(`Booking request: ${tour.title}`)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form className="booking" onSubmit={book}>
      <p className="price">{euro(tour.price_cents)} <span>per person</span></p>
      <label>Date<input type="date" name="date" min={today} required /></label>
      <label>Departure<select name="time">{times.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Guests<input type="number" min={1} max={tour.max_guests} value={guests || ""} onChange={(e) => setGuests(Number(e.target.value))} required /></label>
      <p className="total">Total <strong>{euro(tour.price_cents * (guests || 0))}</strong></p>
      <button className="btn">Request booking by email</button>
      {tour.payment_link && <a className="btn" href={tour.payment_link}>Pay online</a>}
      <small>We confirm availability by email. Nothing is charged here.</small>
    </form>
  );
}

export function TourPage() {
  const { slug } = useParams();
  const { data, error } = useApi<Tour[]>("/tours");
  const { list, toggle } = useWishlist();
  const tour = data?.find((t) => t.slug === slug);
  useEffect(() => { if (tour) document.title = `${tour.title} | Split City Guide`; }, [tour]);
  if (error) return <p className="wrap page error">{error.message}</p>;
  if (!data) return <p className="wrap page">Loading…</p>;
  if (!tour) return <NotFound />;
  return (
    <article className="wrap page">
      <h1>{tour.title}</h1>
      <p>{tour.duration} · up to {tour.max_guests} guests · {tour.departure}</p>
      <button className="link" onClick={() => toggle(tour.slug)}>{list.includes(tour.slug) ? "♥ Saved to wishlist" : "♡ Add to wishlist"}</button>
      {tour.cover && <img className="cover" src={tour.cover} alt={tour.title} />}
      <div className="split">
        <div><p className="lead">{tour.summary}</p><Html html={tour.content} /></div>
        <BookingForm key={tour.id} tour={tour} />
      </div>
    </article>
  );
}
