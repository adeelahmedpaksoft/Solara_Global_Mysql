/** Inactivity rules shared by the auth provider and the idle-logout guard. */
export const IDLE_LIMIT_MS = 10 * 60 * 1000; // signed out after 10 minutes without any activity
export const WARN_BEFORE_MS = 60 * 1000; // warning shown for the last minute
export const KEEPALIVE_MS = 4 * 60 * 1000; // while the person is active, the session is renewed this often
const KEY = 'sg_last_activity';

export const markActive = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked: the in-memory timer still works */ } };
export const lastActive = (): number | null => { try { const v = Number(localStorage.getItem(KEY)); return v > 0 ? v : null; } catch { return null; } };
export const clearActive = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
/** True when we know the person was last active longer ago than the limit (e.g. the laptop was closed overnight). */
export const isStale = () => { const t = lastActive(); return t !== null && Date.now() - t > IDLE_LIMIT_MS; };

/** Remembers that the last sign-out was caused by inactivity, so the sign-in guard shows the right notice. */
let timedOut = false;
export const setTimedOut = (v: boolean) => { timedOut = v; };
export const wasTimedOut = () => timedOut;
