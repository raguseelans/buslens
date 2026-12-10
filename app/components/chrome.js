// Top bar buttons (light/dark, teacher login and logout), the login dialog, the search panel,
// and the site nav (the row of theme links shown on every page).
import { toggleMode } from "../theme.js";
import { esc } from "../util.js";
import { homeHref, digestHref, specHref, currentRoute } from "../router.js";

// Splits a two-word site name like "BusLens" into its two halves, the second shown in the accent
// colour. Used for both the small top-bar wordmark and the big masthead logo.
export function wordmarkHtml(name) {
  const [, first, second] = /^([A-Z][a-z]+)([A-Z].*)$/.exec(name) || [, name, ""];
  return `<span class="wordmark">${esc(first)}<b>${esc(second)}</b></span>`;
}

// The nav shows which page (or theme filter) is current, so it is redrawn on every route change.
export function renderNav(ctx) {
  const nav = document.getElementById("sitenav");
  if (!nav) return;
  const { cur, store } = ctx,
    f = store.state.filters,
    route = currentRoute().name,
    home = route === "home";
  const items = cur.themes
    .map(
      (t) =>
        `<li><a href="${homeHref()}" data-theme="${esc(t.id)}"${home && String(t.id) === f.theme ? ' aria-current="page"' : ""}><span class="dot ${esc(t.colour_key)}"></span>${esc(t.name)}</a></li>`,
    )
    .join("");
  nav.innerHTML =
    `<ul><li><a class="home" href="${homeHref()}"${home && !f.theme ? ' aria-current="page"' : ""}>Home</a></li>${items}` +
    `<li><a href="${digestHref()}"${route === "digest" ? ' aria-current="page"' : ""}>${esc(cur.label("weekly_digest"))}</a></li></ul>`;
  const goHome = (filters) => (e) => {
    e.preventDefault();
    store.state.filters = { q: "", theme: "", source: "", status: "", code: "", ...filters };
    if (location.hash === homeHref()) ctx.render();
    else location.hash = homeHref();
  };
  nav.querySelectorAll("a[data-theme]").forEach((a) => {
    a.onclick = goHome({ theme: a.dataset.theme });
  });
  nav.querySelector("a.home").onclick = goHome({});
}

export function renderAccount(ctx) {
  const el = document.getElementById("account");
  // The theme switch is an icon (half-filled circle); the teacher login lives in the page footer.
  el.innerHTML =
    '<button class="linkbtn iconbtn" id="modebtn" type="button" aria-label="Switch between light and dark mode" title="Switch between light and dark mode"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>' +
    (ctx.store.isTeacher()
      ? '<button class="linkbtn" id="logout" type="button">Log out of teacher view</button>'
      : "");
  const foot = document.getElementById("footer-account");
  if (foot)
    foot.innerHTML = ctx.store.isTeacher()
      ? ""
      : '<button class="linkbtn" id="login-open" type="button">Teacher login</button>';
  document.getElementById("modebtn").onclick = toggleMode;
  const out = document.getElementById("logout"),
    open = document.getElementById("login-open");
  if (out)
    out.onclick = () => {
      ctx.store.teacherLogout();
      ctx.render();
    };
  if (open)
    open.onclick = () => {
      document.getElementById("login").showModal();
      document.getElementById("pw").focus();
    };
}

// The magnifier in the top bar opens a persistent search panel (wired once here, it survives
// route changes). Typing in it filters the articles on the home page.
export function initSearch(ctx) {
  const { cur, store } = ctx,
    btn = document.getElementById("searchbtn"),
    panel = document.getElementById("searchpanel");
  if (!btn || !panel) return;
  panel.innerHTML =
    '<form class="sp-form" role="search">' +
    `<input id="fq" type="search" placeholder="Search headlines, topics or terms" aria-label="Search headlines, topics or terms" autocomplete="off" />` +
    `<a class="linkbtn" href="${specHref()}">${esc(cur.label("browse_spec"))}</a>` +
    '<button type="button" class="linkbtn" id="spclose">Close</button></form>';
  const input = document.getElementById("fq");
  const set = (open) => {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      input.value = store.state.filters.q;
      input.focus();
    }
  };
  btn.onclick = () => set(panel.hidden);
  document.getElementById("spclose").onclick = () => {
    set(false);
    btn.focus();
  };
  panel.querySelector("a").onclick = () => set(false);
  panel.querySelector("form").onsubmit = (e) => e.preventDefault();
  panel.onkeydown = (e) => {
    if (e.key === "Escape") {
      set(false);
      btn.focus();
    }
  };
  input.oninput = () => {
    store.state.filters = { ...store.state.filters, q: input.value, theme: "", code: "" };
    if (currentRoute().name !== "home") location.hash = homeHref();
    else if (ctx.refreshCards) {
      ctx.refreshCards();
      renderNav(ctx);
    }
  };
}

export function initLogin(ctx) {
  const dialog = document.getElementById("login"),
    err = document.getElementById("loginerr");
  document.getElementById("logincancel").onclick = () => dialog.close();
  document.getElementById("loginform").onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    try {
      await ctx.store.teacherLogin(document.getElementById("pw").value);
      document.getElementById("pw").value = "";
      dialog.close();
      ctx.render();
    } catch (ex) {
      err.textContent =
        ex && ex.message === "secure"
          ? "Teacher login needs a secure (https) connection."
          : "That password did not work. Please try again.";
      err.hidden = false;
    }
  };
}
