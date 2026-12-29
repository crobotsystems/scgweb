import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApi, type Post, type Tour } from "../api";
import { Search } from "../Layout";
import { NextDepartures, Sun, TripFinder, Weather } from "../widgets";
import { PostCard, TourCard } from "./Cards";

const UPLOADS = "https://splitcityguide.net/wp-content/uploads/2026";
const SLIDES = [`${UPLOADS}/10/665_1920.jpg`, `${UPLOADS}/11/uvala.jpg`, `${UPLOADS}/11/marjanske-skale.jpg`];

const CARDS = [
  ["Sea tours", "Boats, bays and island days", "/travel-category/sea-tours/", `${UPLOADS}/11/uvala.jpg`],
  ["Land tours", "Fortresses, ruins and mountain views", "/travel-category/land-tours/", `${UPLOADS}/12/0vk7777ds80v-720x480.jpeg`],
  ["Unique tours", "Stories you will not get elsewhere", "/travel-category/unique-tours/", `${UPLOADS}/10/80x.jpeg`],
  ["Food & culture", "Konobas, markets and coffee", "/category/foodculture/", `${UPLOADS}/12/dx22227b-720x480.jpeg`],
];

function Hero() {
  const [slide, set] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => set((s) => (s + 1) % SLIDES.length), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="hero">
      {SLIDES.map((src, i) => <div key={src} className={i === slide ? "slide on" : "slide"} style={{ backgroundImage: `url(${src})` }} />)}
      <div className="wrap">
        <p className="eyebrow">Split · Dalmatia · Croatia</p>
        <h1>Split, the way <em>locals</em> know it</h1>
        <p>Boat days to the islands, walks through the old town and the konobas we actually eat in.</p>
        <div className="actions"><Link className="btn" to="/experiences/">Browse experiences</Link><Link className="btn ghost" to="/articles/">Read the guide</Link></div>
        <Search />
        <div className="dots">{SLIDES.map((s, i) => <button key={s} aria-label={`Photo ${i + 1}`} aria-pressed={i === slide} onClick={() => set(i)} />)}</div>
      </div>
    </section>
  );
}

export default function Home() {
  const { data } = useApi<{ posts: Post[] }>("/posts?limit=5");
  const { data: tours = [] } = useApi<Tour[]>("/tours");
  return (
    <>
      <Hero />
      <section className="wrap widgets" aria-label="Plan today">
        <Sun /><Weather /><NextDepartures tours={tours} /><TripFinder tours={tours} />
      </section>
      <section className="wrap">
        <h2>Browse by experience</h2>
        <div className="grid four">{CARDS.map(([n, d, to, img]) =>
          <Link className="tile" key={to} to={to} style={{ backgroundImage: `linear-gradient(transparent 25%, rgb(4 28 40 / .88)), url(${img})` }}><h3>{n}</h3><p>{d}</p></Link>)}</div>
      </section>
      <section className="wrap"><h2>Our tours</h2><div className="grid">{tours.map((t) => <TourCard key={t.id} t={t} />)}</div></section>
      <blockquote className="wrap">Most guides tell you what to see. We would rather tell you when to go, where to stand and which boat is worth the money.</blockquote>
      {!!data?.posts.length && (
        <section className="wrap"><h2>Latest from the guide</h2><div className="grid feature">{data.posts.map((p) => <PostCard key={p.slug} p={p} />)}</div></section>
      )}
      <section className="wrap cta"><h2>Ready to see Split like a local?</h2><Link className="btn" to="/experiences/">Browse experiences</Link></section>
    </>
  );
}
