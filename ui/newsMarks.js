/* Which announcements a person has read or deleted, kept in this browser.
   Only their numbers are kept, nothing is sent to the server, and the screens
   work the same when the browser keeps nothing. Closing an announcement in
   earlier versions marked it read.

   The home screen's list and the window an unread announcement opens with on
   arrival share these marks; a change made in one is announced with
   NEWS_CHANGED so the other shows it. */

const NEWS_READ = "yazem.news.read";
const NEWS_DELETED = "yazem.news.deleted";
const NEWS_CLOSED_BEFORE = "yazem.news.hidden";
// The announcements that have opened a window on arrival once.
const NEWS_POPPED = "yazem.news.popped";
// In this browser's session: a window for an announcement has been shown.
const NEWS_GREETED = "yazem.news.greeted";

export const NEWS_CHANGED = "yazem:news-marks";

function storedIds(key) {
  try {
    const ids = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
  } catch { return []; }
}

export function newsMarks() {
  const read = [...new Set([...storedIds(NEWS_CLOSED_BEFORE), ...storedIds(NEWS_READ)])];
  return { read, deleted: storedIds(NEWS_DELETED) };
}

export function markNews(id, how) {
  const now = newsMarks();
  const without = (ids) => ids.filter((x) => x !== id);
  const next = {
    // Deleting leaves the read mark as it was, so undoing it puts the
    // announcement back where it stood.
    read: how === "unread" ? without(now.read)
      : how === "read" ? [...without(now.read), id] : now.read,
    deleted: how === "deleted" ? [...without(now.deleted), id]
      : how === "restore" ? without(now.deleted) : now.deleted,
  };
  try {
    window.localStorage.setItem(NEWS_READ, JSON.stringify(next.read.slice(-200)));
    window.localStorage.setItem(NEWS_DELETED, JSON.stringify(next.deleted.slice(-200)));
    window.localStorage.removeItem(NEWS_CLOSED_BEFORE);
  } catch { /* kept for this visit only */ }
  try { window.dispatchEvent(new Event(NEWS_CHANGED)); } catch { /* nobody to tell */ }
  return next;
}

/* The unread announcement to open a window with on arrival: the newest one
   that has not opened one before. None once a window has been shown in this
   session, so a visit brings at most one. */
export function arrivalNews(list) {
  try {
    if (window.sessionStorage.getItem(NEWS_GREETED)) return null;
  } catch { /* nothing kept: one window for this page */ }
  const { read, deleted } = newsMarks();
  const popped = storedIds(NEWS_POPPED);
  const unread = (list ?? []).filter((n) => Number.isInteger(n.id)
    && !read.includes(n.id) && !deleted.includes(n.id));
  const fresh = unread.filter((n) => !popped.includes(n.id))
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at) || b.id - a.id);
  if (!fresh.length) return null;
  return { item: fresh[0], others: unread.length - 1 };
}

/* The window for this announcement has been shown: it does not open again
   for it, and no other opens in this session. */
export function markPopped(id) {
  try {
    const popped = [...storedIds(NEWS_POPPED).filter((x) => x !== id), id];
    window.localStorage.setItem(NEWS_POPPED, JSON.stringify(popped.slice(-200)));
  } catch { /* the window may come again */ }
  try { window.sessionStorage.setItem(NEWS_GREETED, "1"); } catch { /* as above */ }
}
