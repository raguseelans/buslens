// Top bar buttons (light/dark, teacher login and logout) and the login dialog.
import { toggleMode } from "../theme.js";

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
