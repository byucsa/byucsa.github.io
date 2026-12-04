// Events page: fills the Upcoming and Past sections from the database (synced
// hourly from the CSA Luma calendar). On success it replaces the page's
// placeholder cards; if the database can't be reached, or in demo mode, the
// placeholders are left untouched as a fallback.
import { DEMO, getClient } from "./auth.js";

const TZ = "America/Denver";

function denverDate(d) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function monShort(d) { return new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short" }).format(d); }
function dayNum(d) { return new Intl.DateTimeFormat("en-US", { timeZone: TZ, day: "numeric" }).format(d); }
function timeStr(d) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })
    .format(d).replace(" AM", " am").replace(" PM", " pm");
}
function isSafeUrl(url) {
  try { return ["https:", "http:"].includes(new URL(url).protocol); } catch { return false; }
}

function card(ev) {
  const start = new Date(ev.starts_at);
  const art = document.createElement("article");
  art.className = "event";

  const date = document.createElement("div");
  date.className = "event__date";
  const mon = document.createElement("div");
  mon.className = "event__mon";
  mon.textContent = monShort(start);
  const day = document.createElement("div");
  day.className = "event__day";
  day.textContent = dayNum(start);
  date.append(mon, day);

  const body = document.createElement("div");
  const h3 = document.createElement("h3");
  if (ev.url && isSafeUrl(ev.url)) {
    const a = document.createElement("a");
    a.href = ev.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = ev.title;
    h3.append(a);
  } else {
    h3.textContent = ev.title;
  }
  const p = document.createElement("p");
  const place = String(ev.location || "").split(",")[0].trim();
  p.textContent = [timeStr(start), place].filter(Boolean).join(" · ");
  body.append(h3, p);

  art.append(date, body);
  return art;
}

(async () => {
  if (DEMO) return;
  const list = document.querySelector("[data-events-list]");
  if (!list) return;

  let rows;
  try {
    const sb = await getClient();
    const res = await sb.from("events")
      .select("title, starts_at, ends_at, location, url")
      .order("starts_at", { ascending: true });
    if (res.error || !res.data) return;
    rows = res.data.filter((e) => e.starts_at);
  } catch { return; }

  const today = denverDate(new Date());
  const upcoming = rows.filter((e) => denverDate(new Date(e.starts_at)) >= today);
  const past = rows.filter((e) => denverDate(new Date(e.starts_at)) < today).reverse();

  list.innerHTML = "";
  if (upcoming.length) {
    upcoming.forEach((e) => list.append(card(e)));
  } else {
    const none = document.createElement("p");
    none.className = "lead";
    none.style.fontSize = "16px";
    none.textContent = "No upcoming events are scheduled right now — check back soon, or subscribe to the calendar above.";
    list.append(none);
  }

  const pastList = document.querySelector("[data-past-events]");
  const pastSection = document.querySelector("[data-past-section]");
  if (pastList && past.length) {
    past.forEach((e) => pastList.append(card(e)));
    if (pastSection) pastSection.hidden = false;
  }
})();
