// Builds an article page from the block list. It contains no article content of its own.
import { BLOCKS } from "../blocks/index.js";
import { heroHtml, mountHero } from "./hero.js";
import { articleHref, homeHref } from "../router.js";
import { esc, jumpToSection } from "../util.js";

let stopSpy = null;
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;

// Every section is a heading you tap to open, like an accordion: all start closed, and opening
// one closes the others, so the page is a few screens shorter instead of one long scroll. The text is all still there
// (and prints open). A link to a section, or a pill in the contents bar, opens it.
function foldSections(app, art, ctx, parts) {
  const folds = [];
  parts.forEach(({ b }) => {
    const sec = b.fold && app.querySelector(`#sec-${b.id}`);
    const h2 = sec && sec.querySelector(":scope > h2");
    if (!h2) return;
    const body = document.createElement("div");
    body.className = "foldbody";
    body.id = `fold-${b.id}`;
    body.hidden = true;
    while (h2.nextSibling) body.append(h2.nextSibling);
    sec.append(body);
    const meta = b.foldMeta
      ? b.foldMeta(art, ctx)
      : ctx.cur.label("fold_read", { n: Math.max(1, Math.ceil(words(body.textContent) / 200)) });
    const title = h2.textContent;
    h2.innerHTML =
      '<button type="button" class="foldbtn" aria-expanded="false"><span class="ft"></span><span class="fm"></span></button>';
    const btn = h2.firstChild;
    btn.setAttribute("aria-controls", body.id);
    btn.querySelector(".ft").textContent = title;
    const f = { sec, body, btn };
    f.set = (open) => {
      body.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".fm").textContent =
        `${meta} \u00b7 ${ctx.cur.label(open ? "fold_hide" : "fold_show")}`;
      sec.classList.toggle("opened", open);
    };
    btn.onclick = () => {
      if (body.hidden) {
        // opening one closes the others; the ones above shrink, so bring this one to the top
        folds.forEach((o) => o !== f && o.set(false));
        f.set(true);
        sec.scrollIntoView();
      } else f.set(false);
      app.dispatchEvent(new Event("foldchange"));
    };
    sec.classList.add("folded");
    folds.push(f);
    f.set(false);
  });
}

// The contents list marks the section you are in: the last one whose top has passed a line a third of the way down
// the screen. It works from the scroll position (not from sections entering and leaving view), so it stays right when
// sections above open and close.
function watchSections(app) {
  if (stopSpy) stopSpy();
  const links = [...app.querySelectorAll("nav.toc a[data-scroll]")];
  if (!links.length) return;
  const secs = links.map((l) => document.getElementById(l.dataset.scroll));
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = window.innerHeight * 0.33;
    let cur = -1;
    secs.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top <= line) cur = i;
    });
    links.forEach((l, i) => {
      const on = i === cur;
      l.classList.toggle("active", on);
      // On a phone the contents bar scrolls sideways: keep the current section's pill in view.
      const bar = l.parentElement;
      if (on && bar.scrollWidth > bar.clientWidth)
        bar.scrollTo({ left: l.offsetLeft - (bar.clientWidth - l.offsetWidth) / 2 });
    });
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", soon, { passive: true });
  window.addEventListener("resize", soon);
  app.addEventListener("foldchange", soon);
  stopSpy = () => {
    window.removeEventListener("scroll", soon);
    window.removeEventListener("resize", soon);
    app.removeEventListener("foldchange", soon);
    if (frame) cancelAnimationFrame(frame);
  };
  update();
}

export async function renderArticle(ctx, id) {
  const app = document.getElementById("app");
  let art;
  try {
    art = await ctx.store.loadArticle(id);
  } catch (e) {
    document.body.dataset.colour = "";
    ctx.renderTeacherBar(null);
    app.innerHTML =
      '<div class="dash" style="padding-top:0"><p class="empty">That article could not be found. It may not be published yet. <a href="' +
      homeHref() +
      '">Back to all articles</a></p></div>';
    return;
  }
  const theme = art.mapping ? ctx.cur.themeOf(art.mapping.primary) : null;
  document.body.dataset.colour = theme ? theme.colour_key : "";
  ctx.renderTeacherBar(art);

  const parts = BLOCKS.map((b) => ({ b, html: b.render(art, ctx) })).filter((p) => p.html);
  const toc =
    '<nav class="toc no-print" aria-label="Contents">' +
    parts
      .map(
        (p) =>
          `<a href="${articleHref(art.id, "sec-" + p.b.id)}" data-scroll="sec-${p.b.id}">${esc(ctx.cur.label(p.b.navKey))}</a>`,
      )
      .join("") +
    "</nav>";
  app.innerHTML =
    '<div class="layout"><a class="back no-print" href="' +
    homeHref() +
    '">&larr; All articles</a>' +
    `<main>${heroHtml(art, ctx)}${toc}${parts.map((p) => p.html).join("")}</main></div>`;

  app.querySelectorAll("nav.toc a[data-scroll]").forEach((l) => {
    // A real link: it changes the address, so Back and a reload return to that section. Choosing the section
    // that is already in the address changes nothing, so scroll to it by hand.
    l.onclick = (e) => {
      if (location.hash === l.getAttribute("href")) {
        e.preventDefault();
        jumpToSection(l.dataset.scroll);
      }
    };
  });
  document.getElementById("printbtn").onclick = () => window.print();
  foldSections(app, art, ctx, parts);
  mountHero(app, art, ctx);
  watchSections(app);
  parts.forEach((p) => p.b.mount && p.b.mount(app, art, ctx));
  document.title = `${art.meta.headline} | ${ctx.cur.config.site.name}`;
}
