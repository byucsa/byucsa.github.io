// Home page "at a glance" card: shows the next event from the CSA Luma calendar
// (synced hourly into the database). If nothing is scheduled, or the database
// can't be reached, the regular meeting text written into the page stays.
import { DEMO, getClient } from "./auth.js";

const TZ = "America/Denver";

function isSafeUrl(url) {
  try { return ["https:", "http:"].includes(new URL(url).protocol); } catch { return false; }
}

function denverDate(d) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function when(ev) {
  const start = new Date(ev.starts_at);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" }).format(start);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })
    .format(start).replace(" AM", " am").replace(" PM", " pm");
  return `${day} · ${time}`;
}

(async () => {
  if (DEMO) return;
  const label = document.querySelector("[data-next-label]");
  const title = document.querySelector("[data-next-title]");
  const meta = document.querySelector("[data-next-meta]");
  if (!label || !title || !meta) return;
  let ev;
  try {
    const sb = await getClient();
    const { data, error } = await sb.from("events")
      .select("title, starts_at, ends_at, location, url")
      .order("starts_at", { ascending: true });
    if (error || !data || !data.length) return;
    // Show the soonest event whose day hasn't passed yet: today's event stays
    // on the card all day (even after it starts), then it rolls to the next one.
    const today = denverDate(new Date());
    ev = data.find((e) => e.starts_at && denverDate(new Date(e.starts_at)) >= today);
    if (!ev) return;
  } catch { return; }

  label.textContent = "Next event";
  title.textContent = ev.title;
  const place = String(ev.location || "").split(",")[0].trim();
  meta.textContent = [when(ev), place].filter(Boolean).join(" · ") + " · ";
  const link = document.createElement("a");
  if (ev.url && isSafeUrl(ev.url)) {
    link.href = ev.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Event details →";
  } else {
    link.href = "events.html";
    link.textContent = "Events calendar →";
  }
  meta.append(link);
})();
