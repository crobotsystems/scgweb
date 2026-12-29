import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import Home from "./pages/Home";
import { Article, Articles } from "./pages/Guide";
import { Experiences, TourPage, Wishlist } from "./pages/Tours";
import { Contact, NotFound } from "./pages/Other";
import "./styles.css";

const Admin = lazy(() => import("./admin/Admin"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Suspense fallback={<p className="wrap">Loading…</p>}>
        <Routes>
          <Route path="/admin/*" element={<Admin />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="experiences" element={<Experiences />} />
            <Route path="travel-category/:category" element={<Experiences />} />
            <Route path="tour/:slug" element={<TourPage />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="articles" element={<Articles />} />
            <Route path="articles/page/:page" element={<Articles />} />
            <Route path="category/:category" element={<Articles />} />
            <Route path="search" element={<Articles />} />
            <Route path="contact" element={<Contact />} />
            <Route path=":slug" element={<Article />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
