// Hash routes: "#/" is the home page (the article list), "#/a/<id>" is an article, "#/spec" browses by spec code.
// Any other address falls back to the home page.

export function currentRoute() {
  // "#/a/<id>" is an article; "#/a/<id>/sec-<name>" is the same article, scrolled to one of its sections.
  const art = /^#\/a\/([^/]+)(?:\/(sec-[\w-]+))?$/.exec(location.hash);
  if (art)
    return { name: "article", id: decodeURIComponent(art[1]), ...(art[2] ? { sec: art[2] } : {}) };
  if (/^#\/spec\/?$/.test(location.hash)) return { name: "spec" };
  if (/^#\/digest\/?$/.test(location.hash)) return { name: "digest" };
  return { name: "home" };
}

export function articleHref(id, sec) {
  return "#/a/" + encodeURIComponent(id) + (sec ? "/" + sec : "");
}

export function specHref() {
  return "#/spec";
}

export function digestHref() {
  return "#/digest";
}

export function homeHref() {
  return "#/";
}

export function onRouteChange(fn) {
  window.addEventListener("hashchange", async () => {
    await fn();
    if (!currentRoute().sec) window.scrollTo(0, 0); // a section link scrolls to its section instead
  });
}
