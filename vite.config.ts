import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from https://<owner>.github.io/scgweb/ — set to "/" if you add a custom domain.
export default defineConfig({ base: process.env.SITE_BASE || "/scgweb/", plugins: [react()] });
