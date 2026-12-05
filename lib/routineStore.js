// Saves the routine in the browser (localStorage) so the demo works without a backend.
//
// Two copies are kept, like a real system:
//   - PUBLISHED: what teachers and students see
//   - DRAFT:     what Avash is still editing in the routine builder
// Clicking "Publish" copies the draft into published.
//
// Later, with the backend, these functions become API calls:
//   loadPublished() -> GET  /api/routine
//   saveDraft()     -> PUT  /api/routine/draft
//   publishDraft()  -> POST /api/routine/publish  (the server sends notifications)
import { CLASS_SESSIONS, INITIAL_PUBLISHED_AT } from "@/lib/routineMock";

const PUBLISHED_KEY = "avash_routine_published";
const DRAFT_KEY = "avash_routine_draft";

function read(key) {
  if (typeof window === "undefined") return null; // no localStorage on the server
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// { sessions: [...], publishedAt: "2026-12-05T08:00:00" }
export function loadPublished() {
  return read(PUBLISHED_KEY) ?? { sessions: CLASS_SESSIONS, publishedAt: INITIAL_PUBLISHED_AT };
}

// The admin's working copy. If there is no draft, start from the published routine.
export function loadDraft() {
  return read(DRAFT_KEY) ?? loadPublished().sessions;
}

export function saveDraft(sessions) {
  write(DRAFT_KEY, sessions);
}

export function discardDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {}
}

// Returns the new published object
export function publishDraft(sessions) {
  const published = { sessions, publishedAt: new Date().toISOString() };
  write(PUBLISHED_KEY, published);
  discardDraft();
  return published;
}

// Which classes should this user see?
// admin -> all, teacher -> the classes they teach, student -> their batch's classes
export function getSessionsForUser(user, sessions = loadPublished().sessions) {
  if (!user) return [];
  if (user.role === "admin") return sessions;
  if (user.role === "teacher") return sessions.filter((c) => c.teacherId === user.id);
  return sessions.filter((c) => c.batchId === user.batch);
}
