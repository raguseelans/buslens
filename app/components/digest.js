// The digest: the newest article and everything published in the seven days before it, grouped by theme.
import { esc, fmtDate } from "../util.js";
import { homeHref } from "../router.js";
import { cardHtml } from "./home.js";

const DAY = 24 * 3600 * 1000;

export function renderDigest(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app");
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);
  const list = store
    .entries()
    .filter((e) => e.relevant && e.published)
    .sort((a, b) => b.published.localeCompare(a.published));
  let body = `<p class="empty">${esc(cur.label("digest_empty"))}</p>`,
    range = "";
  if (list.length) {
    const newest = Date.parse(list[0].published);
    const week = list.filter((e) => newest - Date.parse(e.published) < 7 * DAY);
    range = cur.label("digest_range", { date: fmtDate(list[0].published) });
    body = cur.themes
      .map((t) => {
        const items = week.filter((e) => {
          const th = cur.themeOf(e.primary);
          return th && th.id === t.id;
        });
        return items.length
          ? `<h2 class="digesttheme">${esc(t.label)} &middot; ${esc(t.name)}</h2><div class="picker">${items.map((e) => cardHtml(e, cur, ctx.isTeacher(), false)).join("")}</div>`
          : "";
      })
      .join("");
  }
  app.innerHTML =
    `<div class="dash" style="padding-top:0"><nav class="no-print"><a class="back" href="${homeHref()}">&larr; ${esc(cur.label("back_list"))}</a></nav>` +
    `<div class="intro"><h1>${esc(cur.label("digest_title"))}</h1><p>${esc(range)}</p></div>${body}</div>`;
  document.title = `${cur.label("digest_title")} | ${cur.config.site.name}`;
}
