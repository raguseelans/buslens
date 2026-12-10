// Top bar buttons (light/dark, teacher login and logout), the login dialog, and the site nav
// (the row of theme links shown on every page).
import { toggleMode } from "../theme.js";
import { esc } from "../util.js";
import { homeHref, digestHref } from "../router.js";

// Splits a two-word site name like "BusLens" into its two halves, the second shown in the accent
// colour. Used for both the small top-bar wordmark and the big masthead logo.
export function wordmarkHtml(name) {
  const [, first, second] = /^([A-Z][a-z]+)([A-Z].*)$/.exec(name) || [, name, ""];
  return `<span class="wordmark">${esc(first)}<b>${esc(second)}</b></span>`;
}

// The nav is the same on every page and never changes while the page is open, so it is drawn
// once at start-up rather than re-rendered on every route change.
export function renderNav(ctx) {
  const nav = document.getElementById("sitenav");
  if (!nav) return;
  const cur = ctx.cur;
  const items = cur.themes
    .map(
      (t) =>
        `<li><a href="${homeHref()}" data-theme="${esc(t.id)}"><span class="dot ${esc(t.colour_key)}"></span>${esc(t.name)}</a></li>`,
    )
    .join("");
  nav.innerHTML =
    `<ul><li><a class="home" href="${homeHref()}">Home</a></li>${items}` +
    `<li><a href="${digestHref()}">${esc(cur.label("weekly_digest"))}</a></li></ul>`;
  nav.querySelectorAll("a[data-theme]").forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault();
      ctx.store.setFilter("theme", a.dataset.theme);
      if (location.hash === homeHref()) ctx.render();
      else location.hash = homeHref();
    };
  });
  nav.querySelector("a.home").onclick = (e) => {
    if (location.hash !== homeHref()) return;
    e.preventDefault();
    ctx.store.state.filters = { q: "", theme: "", source: "", status: "", code: "" };
    ctx.render();
  };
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

// The magnifier in the top bar: it goes to the home page (if not there already) and opens the
// hidden search panel there, focusing its text box.
export function initSearch(ctx) {
  const btn = document.getElementById("searchbtn");
  if (!btn) return;
  btn.onclick = () => {
    if (location.hash !== homeHref()) {
      history.replaceState(null, "", homeHref());
      ctx.render();
    }
    const panel = document.getElementById("searchpanel"),
      input = document.getElementById("fq");
    if (panel) panel.hidden = false;
    if (input) input.focus();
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
