// Start-up: load the config and index, then draw whichever page the address asks for.
import * as store from "./store.js";
import { makeCurriculum } from "./curriculum.js";
import { currentRoute, onRouteChange } from "./router.js";
import { initMode } from "./theme.js";
import { esc, focusHeading, jumpToSection } from "./util.js";
import {
  renderAccount,
  initLogin,
  initSearch,
  renderNav,
  wordmarkHtml,
} from "./components/chrome.js";
import { renderTeacherBar } from "./components/teacher.js";
import { renderHome } from "./components/home.js";
import { renderArticle } from "./components/article.js";
import { renderSpec } from "./components/spec.js";
import { renderDigest } from "./components/digest.js";

const ctx = {
  store,
  cur: null,
  refreshCards: null, // set by home.js while it is showing, so the search panel can redraw just the cards
  isTeacher: () => store.isTeacher(),
  render: () => render(true),
  rerender: () => render(true),
  renderTeacherBar: (art) => renderTeacherBar(ctx, art),
};

let shown = null; // the article on screen, so a link to one of its sections only scrolls

async function render(force) {
  const route = currentRoute();
  if (!force && route.name === "article" && shown === route.id) {
    if (route.sec) jumpToSection(route.sec);
    return;
  }
  document.body.dataset.colour = "";
  ctx.refreshCards = null;
  renderAccount(ctx);
  renderNav(ctx);
  const masthead = document.getElementById("masthead");
  if (masthead && route.name !== "home") masthead.innerHTML = "";
  shown = null;
  if (route.name === "article") {
    await renderArticle(ctx, route.id);
    shown = route.id;
  } else if (route.name === "spec") renderSpec(ctx);
  else if (route.name === "digest") renderDigest(ctx);
  else renderHome(ctx);
  if (route.sec) jumpToSection(route.sec);
  else focusHeading();
}

async function start() {
  initMode();
  try {
    await store.init();
    ctx.cur = makeCurriculum(store.state.config);
  } catch (e) {
    document.getElementById("app").innerHTML =
      `<div class="dash"><p class="empty">${esc(e.message || "The articles could not be loaded. Please refresh the page.")}</p></div>`;
    return;
  }
  const site = ctx.cur.config.site;
  document.querySelector(".brand").innerHTML =
    wordmarkHtml(site.name) + `<span class="tag-line">${esc(site.tagline)}</span>`;
  initLogin(ctx);
  initSearch(ctx);
  onRouteChange(render);
  render();
}

start();
