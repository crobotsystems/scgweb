import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CATEGORIES, TOUR_CATEGORIES } from "./api";

export function Search() {
  const go = useNavigate();
  return (
    <form className="search" role="search" onSubmit={(e) => {
      e.preventDefault();
      const q = String(new FormData(e.currentTarget).get("q")).trim();
      if (q) go(`/search?q=${encodeURIComponent(q)}`);
    }}>
      <input name="q" type="search" placeholder="Search the guide" aria-label="Search the guide" />
      <button>Search</button>
    </form>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);
  useEffect(() => { if (!pathname.startsWith("/tour/")) document.title = "Split City Guide"; }, [pathname]);

  return (
    <>
      <header className={pathname === "/" ? "top over" : "top"}>
        <div className="wrap bar">
          <Link to="/" className="logo">Split <em>City Guide</em></Link>
          <button className="menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
          <nav className={open ? "open" : ""}>
            <NavLink to="/" end>Home</NavLink>
            <div className="drop">
              <NavLink to="/experiences/">Experiences</NavLink>
              <div>{Object.entries(TOUR_CATEGORIES).map(([s, n]) => <Link key={s} to={`/travel-category/${s}/`}>{n}</Link>)}</div>
            </div>
            <div className="drop">
              <NavLink to="/articles/">Guide</NavLink>
              <div>{Object.entries(CATEGORIES).map(([s, n]) => <Link key={s} to={`/category/${s}/`}>{n}</Link>)}</div>
            </div>
            <NavLink to="/contact/">Contact</NavLink>
            <a href="https://luna.splitcityguide.net" rel="noopener">LUNA</a>
            <NavLink to="/wishlist" aria-label="Wishlist">♡</NavLink>
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer>
        <div className="wrap cols">
          <div><p className="logo">Split <em>City Guide</em></p><p>Split · Dalmatia · Croatia</p><p><a href="mailto:info@splitcityguide.net">info@splitcityguide.net</a></p></div>
          <div><h3>Guide</h3>{Object.entries(CATEGORIES).map(([s, n]) => <Link key={s} to={`/category/${s}/`}>{n}</Link>)}</div>
          <div><h3>Search</h3><Search /></div>
        </div>
        <p className="wrap small">© {new Date().getFullYear()} Split City Guide · <Link to="/admin">Admin</Link></p>
      </footer>
    </>
  );
}
