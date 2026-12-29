import { Link } from "react-router-dom";
import { useApi, type Post } from "../api";
import { sunTimes } from "../sun";
import { PostCard } from "./Cards";

const CARDS = [
  ["Sea tours", "Boats, bays and island days", "/travel-category/sea-tours/"],
  ["Land tours", "Fortresses, ruins and mountain views", "/travel-category/land-tours/"],
  ["Unique tours", "Stories you will not get elsewhere", "/travel-category/unique-tours/"],
  ["Food & culture", "Konobas, markets and coffee", "/category/foodculture/"],
];

export default function Home() {
  const { data } = useApi<{ posts: Post[] }>("/posts?limit=5");
  const sun = sunTimes();
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Split, the way <em>locals</em> know it</h1>
          <p>Boat days to the islands, walks through the old town and the konobas we actually eat in.</p>
          <Link className="btn" to="/experiences/">Browse experiences</Link>
        </div>
      </section>
      <section className="wrap today" aria-label="Today in Split">
        <strong>Today in Split</strong>
        <span>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Zagreb" })}</span>
        <span>Sunrise {sun.sunrise}</span><span>Sunset {sun.sunset}</span><span>Daylight {sun.daylight}</span>
      </section>
      <section className="wrap">
        <h2>Browse by experience</h2>
        <div className="grid four">{CARDS.map(([n, d, to]) => <Link className="tile" key={to} to={to}><h3>{n}</h3><p>{d}</p></Link>)}</div>
      </section>
      <blockquote className="wrap">Most guides tell you what to see. We would rather tell you when to go, where to stand and which boat is worth the money.</blockquote>
      {!!data?.posts.length && (
        <section className="wrap"><h2>Latest from the guide</h2><div className="grid">{data.posts.map((p) => <PostCard key={p.id} p={p} />)}</div></section>
      )}
      <section className="wrap cta"><h2>Ready to see Split like a local?</h2><Link className="btn" to="/experiences/">Browse experiences</Link></section>
    </>
  );
}
