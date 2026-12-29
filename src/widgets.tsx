import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { euro, TOUR_CATEGORIES, tourCategory, type Tour } from "./api";
import { sunTimes } from "./sun";

function useNow() {
  const [now, set] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => set(new Date()), 30_000); return () => clearInterval(t); }, []);
  return now;
}
const zagreb = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-GB", { timeZone: "Europe/Zagreb", ...o });

const icon = (symbol = "") =>
  /thunder/.test(symbol) ? "⛈️" : /snow|sleet/.test(symbol) ? "🌨️" : /rain/.test(symbol) ? "🌧️" : /fog/.test(symbol) ? "🌫️"
  : /partlycloudy|fair/.test(symbol) ? (/night/.test(symbol) ? "☁️" : "⛅") : /cloudy/.test(symbol) ? "☁️" : /night/.test(symbol) ? "🌙" : "☀️";

export function Weather() {
  const [series, set] = useState<any[] | null>();
  useEffect(() => {
    fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=43.508&lon=16.44")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => set(d.properties.timeseries), () => set(null));
  }, []);
  const now = series?.[0];
  const noons = series?.filter((s) => s.time.endsWith("T12:00:00Z") && s.time.slice(0, 10) > now.time.slice(0, 10)).slice(0, 3);
  return (
    <div className="widget weather">
      <h3>Weather now</h3>
      {series === null && <p>Forecast unavailable right now.</p>}
      {series === undefined && <p>Loading…</p>}
      {now && <>
        <p className="big">{icon(now.data.next_1_hours?.summary.symbol_code)} {Math.round(now.data.instant.details.air_temperature)}°C</p>
        <p>Wind {Math.round(now.data.instant.details.wind_speed * 3.6)} km/h</p>
        <ul>{noons?.map((s) => <li key={s.time}>
          <span>{zagreb(new Date(s.time), { weekday: "short" })}</span><span>{icon(s.data.next_6_hours?.summary.symbol_code)}</span>
          <span>{Math.round(s.data.instant.details.air_temperature)}°</span></li>)}</ul>
        <small>Data: <a href="https://www.met.no/en" rel="noopener">MET Norway</a></small>
      </>}
    </div>
  );
}

export function Sun() {
  const now = useNow();
  const sun = sunTimes(now);
  const t = Math.min(1, Math.max(0, (now.getTime() - sun.riseAt.getTime()) / (sun.setAt.getTime() - sun.riseAt.getTime())));
  const x = 100 - 80 * Math.cos(Math.PI * t), y = 90 - 80 * Math.sin(Math.PI * t);
  const up = now > sun.riseAt && now < sun.setAt;
  return (
    <div className="widget sun">
      <h3>Today in Split</h3>
      <p className="big">{zagreb(now, { hour: "2-digit", minute: "2-digit" })}</p>
      <p>{zagreb(now, { weekday: "long", day: "numeric", month: "long" })}</p>
      <svg viewBox="0 0 200 100" aria-hidden="true">
        <path d="M20 90 A80 80 0 0 1 180 90" fill="none" stroke="currentColor" strokeDasharray="4 5" opacity=".4" />
        {up && <circle cx={x} cy={y} r="9" fill="#f2b134" />}
        <path d="M8 90H192" stroke="currentColor" opacity=".4" />
      </svg>
      <p className="between"><span>↑ {sun.sunrise}</span><span>{sun.daylight}</span><span>↓ {sun.sunset}</span></p>
    </div>
  );
}

export function NextDepartures({ tours }: { tours: Tour[] }) {
  const now = useNow();
  const stamp = now.toLocaleString("sv-SE", { timeZone: "Europe/Zagreb" });
  const today = stamp.slice(0, 10), clock = stamp.slice(11, 16);
  const next = tours.flatMap((t) => {
    const time = t.times.split(",").find((x) => x > clock);
    return [{ t, when: time ? "Today" : "Tomorrow", time: time ?? t.times.split(",")[0], key: `${time ? 0 : 1}${time ?? t.times}${today}` }];
  }).sort((a, b) => a.key.localeCompare(b.key)).slice(0, 3);
  return (
    <div className="widget">
      <h3>Next departures</h3>
      <ul className="rows">{next.map((n) => <li key={n.t.slug}><Link to={`/tour/${n.t.slug}/`}><b>{n.when} {n.time}</b><span>{n.t.title}</span></Link></li>)}</ul>
      <small>Scheduled times; we confirm availability.</small>
    </div>
  );
}

export function TripFinder({ tours }: { tours: Tour[] }) {
  const [kind, setKind] = useState("");
  const [guests, setGuests] = useState(2);
  const found = tours.filter((t) => (!kind || t.category === tourCategory(kind)) && t.max_guests >= guests);
  return (
    <div className="widget">
      <h3>Find your day</h3>
      <label>I want<select value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="">Anything</option>{Object.entries(TOUR_CATEGORIES).map(([s, n]) => <option key={s} value={s}>{n}</option>)}</select></label>
      <label>Travellers: {guests}<input type="range" min={1} max={Math.max(1, ...tours.map((t) => t.max_guests))} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></label>
      <ul className="rows">{found.map((t) => <li key={t.slug}><Link to={`/tour/${t.slug}/`}><b>{euro(t.price_cents * guests)}</b><span>{t.title}</span></Link></li>)}</ul>
      {!found.length && <p><Link to="/contact/">Ask for a custom trip →</Link></p>}
    </div>
  );
}
