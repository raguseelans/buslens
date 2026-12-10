// The home page: a card for each article, filtered by the site nav's theme links. Cards are built
// from index entries only.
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

function sourceOptions(store, current) {
  const sources = [...new Set(store.entries().map((e) => e.source))].sort();
  return (
    `<option value="">All sources</option>` +
    sources
      .map((s) => `<option value="${esc(s)}"${s === current ? " selected" : ""}>${esc(s)}</option>`)
      .join("")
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
    : '<p class="empty" style="grid-column:1/-1">No articles yet.</p>';
}

export function renderHome(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  const site = cur.config.site;
  const masthead = document.getElementById("masthead");
  if (masthead)
    masthead.innerHTML = `<div class="masthead"><p class="date">${esc(today())}</p><p class="logo">${wordmarkHtml(site.name)}</p></div>`;
  const f = store.state.filters;
  app.innerHTML =
    '<div class="dash" style="padding-top:0">' +
    '<div class="searchpanel no-print" id="searchpanel" hidden>' +
    `<input id="fq" type="search" value="${esc(f.q)}" placeholder="Search headlines, topics or terms" aria-label="Search headlines, topics or terms" />` +
    `<select id="fs" aria-label="Filter by source">${sourceOptions(store, f.source)}</select>` +
    '</div><div class="picker" id="cards"></div></div>';
  document.getElementById("fq").oninput = (e) => {
    store.setFilter("q", e.target.value);
    renderCards(ctx);
  };
  document.getElementById("fs").onchange = (e) => {
    store.setFilter("source", e.target.value);
    renderCards(ctx);
  };
  renderCards(ctx);
  document.title = `${cur.config.site.name}: ${cur.config.site.home_title}`;
}
