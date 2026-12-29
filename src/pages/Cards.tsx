import { Link } from "react-router-dom";
import { CATEGORIES, day, euro, type Post, type Tour } from "../api";

export const PostCard = ({ p }: { p: Post }) => (
  <Link className="card" to={`/${p.slug}/`}>
    {p.cover ? <img src={p.cover} alt="" loading="lazy" /> : <div className="ph" />}
    <div><small>{CATEGORIES[p.category] ?? p.category} · {day(p.published_at)}</small><h3>{p.title}</h3><p>{p.excerpt}</p></div>
  </Link>
);

export const TourCard = ({ t }: { t: Tour }) => (
  <Link className="card" to={`/tour/${t.slug}/`}>
    {t.cover ? <img src={t.cover} alt="" loading="lazy" /> : <div className="ph" />}
    <div><small>{t.duration} · up to {t.max_guests} guests</small><h3>{t.title}</h3><p>{t.summary}</p><strong>From {euro(t.price_cents)} per person</strong></div>
  </Link>
);
