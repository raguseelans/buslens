// The home page: search, filters and a card for each article. Cards are built from index entries only.
import { esc, fmtDate } from "../util.js";
import { articleHref } from "../router.js";
import { wordmarkHtml } from "./chrome.js";

const today = () =>
  new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function statusOf(e, cur) {
  return e.relevant
    ? { cls: e.status, label: cur.status(e.status).label }
    : { cls: "notrel", label: cur.label("not_relevant") };
}

function haystack(e, cur) {
  return [
    e.headline,
    e.source,
    e.primary,
    cur.specTitle(e.primary),
    ...(e.secondary || []),
    ...(e.keywords || []),
  ]
    .join(" ")
    .toLowerCase();
}

const WEEK = 7 * 24 * 3600 * 1000;
const isNew = (e) => !!e.published && Date.now() - Date.parse(e.published) < WEEK;

export function cardHtml(e, cur, teacher, lead) {
  const theme = e.relevant ? cur.themeOf(e.primary) : null;
  const st = statusOf(e, cur);
  let tags = "";
  if (theme)
    tags += `<span class="badge">${esc(theme.label)}</span><span class="tag"><b class="code">${esc(e.primary)}</b> ${esc(cur.specTitle(e.primary))}</span>`;
  // Review status is for teachers. Students only see a status when the article is marked not relevant.
  if (isNew(e)) tags += `<span class="newtag">${esc(cur.label("new_badge"))}</span>`;
  if (teacher || !e.relevant) tags += `<span class="status ${esc(st.cls)}">${esc(st.label)}</span>`;
  const body = e.summary
    ? `<p class="clamp">${esc(e.summary)}</p>`
    : e.reason
      ? `<p class="reason"><b>${esc(cur.label("why_not_relevant"))}</b> ${esc(e.reason)}</p>`
      : "";
  return (
    `<article class="pick${lead ? " lead" : ""}"${theme ? ` data-colour="${esc(theme.colour_key)}"` : ""}><div class="tags">${tags}</div>` +
    `<h2><a href="${articleHref(e.id)}">${esc(e.headline)}</a></h2>` +
    `<p class="meta">${esc(e.source)} &middot; ${esc(fmtDate(e.published))}</p>${body}</article>`
  );
}

function renderCards(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    q = f.q.trim().toLowerCase();
  const list = store
    .entries()
    .filter((e) => {
      const theme = e.relevant ? cur.themeOf(e.primary) : null;
      if (f.theme && (!theme || String(theme.id) !== f.theme)) return false;
      if (f.source && e.source !== f.source) return false;
      if (f.status && statusOf(e, cur).label !== f.status) return false;
      if (f.code && !(e.relevant && (e.primary === f.code || (e.secondary || []).includes(f.code))))
        return false;
      return !q || haystack(e, cur).includes(q);
    })
    .sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  document.getElementById("count").textContent =
    (f.code
      ? cur.label("filtered_by_spec", { code: f.code, title: cur.specTitle(f.code) }) + " \u00b7 "
      : "") +
    list.length +
    (list.length === 1 ? " article" : " articles");
  const clear = document.getElementById("fclear");
  if (clear) clear.hidden = !(f.q || f.theme || f.source || f.status || f.code);
  document.getElementById("cards").innerHTML = list.length
    ? list
        // With nothing searched or filtered, the newest article leads as a wider card.
        .map((e, i) =>
          cardHtml(
            e,
            cur,
            ctx.isTeacher(),
            i === 0 && list.length > 2 && !(f.q || f.theme || f.source || f.status || f.code),
          ),
        )
        .join("")
    : '<p class="empty" style="grid-column:1/-1">No articles match. Try clearing the search or filters.</p>';
}

const options = (pairs, current, all) =>
  `<option value="">${all}</option>` +
  pairs
    .map(
      ([v, l]) =>
        `<option value="${esc(v)}"${String(v) === String(current) ? " selected" : ""}>${esc(l)}</option>`,
    )
    .join("");

export function renderHome(ctx) {
  const { cur, store } = ctx,
    f = store.state.filters,
    app = document.getElementById("app");
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  const sources = [...new Set(store.entries().map((e) => e.source))].sort();
  const statuses = store.isTeacher()
    ? [...cur.config.statuses.map((s) => s.label), cur.label("not_relevant")]
    : [];
  const site = cur.config.site;
  const masthead = document.getElementById("masthead");
  if (masthead)
    masthead.innerHTML = `<div class="masthead"><p class="date">${esc(today())}</p><p class="logo">${wordmarkHtml(site.name)}</p></div>`;
  app.innerHTML =
    `<div class="dash" style="padding-top:0"><div class="intro"><h1>${esc(site.home_title)}</h1><p>${esc(site.home_intro)}</p></div>` +
    '<div class="filters no-print" role="search">' +
    `<input id="fq" type="search" placeholder="Search headlines, topics or terms" aria-label="Search articles" value="${esc(f.q)}">` +
    `<select id="fs" aria-label="Filter by source">${options(
      sources.map((s) => [s, s]),
      f.source,
      "All sources",
    )}</select>` +
    (statuses.length
      ? `<select id="fst" aria-label="Filter by status">${options(
          statuses.map((s) => [s, s]),
          f.status,
          "All statuses",
        )}</select>`
      : "") +
    '<div class="filterlinks">' +
    `<button type="button" class="linkbtn" id="fclear" hidden>${esc(cur.label("clear_filters"))}</button>` +
    "</div>" +
    '</div><p class="count" id="count"></p><div class="picker" id="cards"></div></div>';
  const bind = (id, key) => {
    const el = document.getElementById(id);
    if (el)
      el.oninput = el.onchange = (e) => {
        store.setFilter(key, e.target.value);
        renderCards(ctx);
      };
  };
  bind("fq", "q");
  bind("fs", "source");
  bind("fst", "status");
  document.getElementById("fclear").onclick = () => {
    store.state.filters = { q: "", theme: "", source: "", status: "", code: "" };
    renderHome(ctx);
  };
  renderCards(ctx);
  document.title = `${cur.config.site.name}: ${cur.config.site.home_title}`;
}
