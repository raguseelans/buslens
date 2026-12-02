// A small definition box that opens beside a word. One at a time; opens by tap, click or keyboard; Escape or a
// tap elsewhere closes it. `content(button)` returns {title, body}. Used for glossary words and course theory.
export function attachPopovers(root, buttons, content, closeLabel, id) {
  if (!buttons.length) return;
  const pop = document.createElement("div");
  pop.className = "glosspop";
  pop.id = id;
  pop.hidden = true;
  pop.innerHTML =
    '<b class="gt"></b><span class="gd"></span><button type="button" class="gx"></button>';
  pop.querySelector(".gx").textContent = "×";
  pop.querySelector(".gx").setAttribute("aria-label", closeLabel);
  document.body.append(pop);
  let open = null;
  const close = (back) => {
    pop.hidden = true;
    if (open) open.setAttribute("aria-expanded", "false");
    if (back && open) open.focus();
    open = null;
  };
  const place = (btn) => {
    const r = btn.getBoundingClientRect(),
      w = Math.min(320, window.innerWidth - 24);
    pop.style.width = w + "px";
    pop.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
    pop.hidden = false;
    const below = r.bottom + 8,
      h = pop.offsetHeight;
    pop.style.top =
      (below + h > window.innerHeight && r.top - h - 8 > 0 ? r.top - h - 8 : below) + "px";
  };
  buttons.forEach((btn) => {
    // the marked words are inline spans (so they wrap with the text), so give them a button's keys
    btn.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        btn.click();
      }
    };
    btn.onclick = (e) => {
      e.stopPropagation();
      if (open === btn) return close(true);
      if (open) open.setAttribute("aria-expanded", "false");
      const c = content(btn);
      pop.querySelector(".gt").textContent = c.title;
      pop.querySelector(".gd").textContent = c.body;
      btn.setAttribute("aria-expanded", "true");
      btn.setAttribute("aria-controls", id);
      open = btn;
      place(btn);
    };
  });
  pop.querySelector(".gx").onclick = () => close(true);
  const outside = (e) => {
    if (open && !pop.contains(e.target)) close(false);
  };
  const onKey = (e) => {
    if (e.key === "Escape" && open) close(true);
  };
  document.addEventListener("click", outside);
  document.addEventListener("keydown", onKey);
  // The page is rebuilt on every route change; clean up when these buttons are gone.
  const gone = new MutationObserver(() => {
    if (!document.body.contains(buttons[0])) {
      pop.remove();
      document.removeEventListener("click", outside);
      document.removeEventListener("keydown", onKey);
      gone.disconnect();
    }
  });
  gone.observe(document.getElementById("app"), { childList: true });
}
