/** Sunrise and sunset for Split (NOAA approximation, accurate to about a minute). */
export function sunTimes(date = new Date(), lat = 43.508, lon = 16.44) {
  const rad = Math.PI / 180;
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
  const g = (2 * Math.PI / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const at = (minutes: number) => new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + Math.round(minutes) * 60000);
  const rise = 720 - 4 * (lon + ha) - eq;
  const set = 720 - 4 * (lon - ha) - eq;
  const fmt = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zagreb" });
  const len = Math.round(set - rise);
  return { riseAt: at(rise), setAt: at(set), sunrise: fmt(at(rise)), sunset: fmt(at(set)), daylight: `${Math.floor(len / 60)} h ${len % 60} min` };
}
