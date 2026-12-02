// Practice answers kept on this device only (localStorage). Every call is wrapped, because storage can be
// switched off or full (private windows, blocked site data), and the page must work without it.
const PREFIX = "buslens-practice:";

export function loadProgress(id) {
  try {
    const v = JSON.parse(localStorage.getItem(PREFIX + id) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch (e) {
    return {};
  }
}

// Returns true if it was saved.
export function saveProgress(id, data) {
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}
