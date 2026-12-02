// The spec page: every theme and spec code with the number of articles tagged to it.
// Choosing a code sets the code filter and opens the article list.
import { esc } from "../util.js";
import { homeHref } from "../router.js";

const tagged = (e, code) =>
  e.relevant && (e.primary === code || (e.secondary || []).includes(code));

export function renderSpec(ctx) {
  const { cur, store } = ctx,
    app = document.getElementById("app"),
    list = store.entries();
  document.body.dataset.colour = "";
  ctx.renderTeacherBar(null);

  const themes = cur.themes
    .map((t) => {
      const codes = cur.specCodes
        .filter((s) => s.theme === t.id)
        .map((s) => ({ s, n: list.filter((e) => tagged(e, s.code)).length }));
      return { t, codes };
    })
    .filter((x) => x.codes.length);

  const row = ({ s, n }) => {
    const count = n === 1 ? cur.label("spec_one_article") : cur.label("spec_many_articles", { n });
    // Codes with no articles stay one quiet line; the "no articles" wording is there for screen readers only.
    const inner = `<span class="code">${esc(s.code)}</span><span class="stitle">${esc(s.title)}</span><span class="scount${n ? "" : " vh"}">${esc(n ? count : cur.label("spec_no_articles"))}</span>`;
    return n
      ? `<li><a class="specrow" href="${homeHref()}" data-code="${esc(s.code)}">${inner}</a></li>`
      : `<li><span class="specrow empty">${inner}</span></li>`;
  };

  app.innerHTML =
    `<div class="dash" style="padding-top:0"><nav class="no-print"><a class="back" href="${homeHref()}">&larr; ${esc(cur.label("back_list"))}</a></nav>` +
    `<div class="intro"><h1>${esc(cur.label("spec_page_title"))}</h1><p>${esc(cur.label("spec_page_intro"))}</p></div>` +
    themes
      .map(
        ({ t, codes }) =>
          `<details class="spectheme" data-colour="${esc(t.colour_key)}">` + // every theme starts closed
          `<summary><b>${esc(t.label)}</b> ${esc(t.name)}</summary><ul class="speclist">${codes.map(row).join("")}</ul></details>`,
      )
      .join("") +
    "</div>";

  app.querySelectorAll("a.specrow").forEach((a) => {
    a.onclick = () => {
      store.setFilter("code", a.dataset.code);
    };
  });
  // Printing shows every theme open, as it does for the sections of an article.
  const menus = [...app.querySelectorAll("details.spectheme")];
  let was = [];
  window.onbeforeprint = () => {
    was = menus.map((d) => d.open);
    menus.forEach((d) => (d.open = true));
  };
  window.onafterprint = () => menus.forEach((d, i) => (d.open = was[i] || false));
  document.title = `${cur.label("spec_page_title")} | ${cur.config.site.name}`;
}
