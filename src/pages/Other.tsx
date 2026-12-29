import { Link } from "react-router-dom";

export const Contact = () => (
  <section className="wrap page narrow">
    <h1>Contact</h1>
    <p>Split City Guide is a travel guide to Split and Central Dalmatia that connects travellers with local experiences.</p>
    <h2>Travellers</h2>
    <p>Ready-made tours, from palace walks to private speedboat charters, and custom itinerary planning.</p>
    <h2>Local businesses</h2>
    <p>Editorial placements, destination guides and targeted advertising.</p>
    <a className="btn" href="mailto:info@splitcityguide.net">info@splitcityguide.net</a>
  </section>
);

export const NotFound = () => (
  <section className="wrap page narrow"><h1>Page not found</h1><p><Link to="/">Back to the homepage</Link></p></section>
);
