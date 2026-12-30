/**
 * Build shareable Student Studio & Desktop Exam links for any Photoshop exercise.
 * Works cleanly with HashRouter across localhost, Cloudflare Workers, and GitHub Pages.
 */
export function buildExerciseLinks(exerciseId) {
  const safeId = encodeURIComponent(String(exerciseId || '').trim());
  const studioRoute = `/studio/${safeId}`;
  const examRoute = `/studio/${safeId}?desktop=1&exam=1`;
  const origin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname === '/' ? '/' : `${window.location.pathname.replace(/\/$/, '')}/`}`
      : '';
  return {
    studioRoute,
    examRoute,
    studioUrl: origin ? `${origin}#${studioRoute}` : `#${studioRoute}`,
    examUrl: origin ? `${origin}#${examRoute}` : `#${examRoute}`,
  };
}

/**
 * Check whether an exercise was created by a Teacher manually or via Gemini AI.
 */
export function isTeacherAiExercise(ex) {
  if (!ex) return false;
  const id = String(ex.id || '');
  return (
    Boolean(ex.createdBy) ||
    id.startsWith('ex-ai-') ||
    id.startsWith('ex-custom-') ||
    (!ex.tiet && !id.startsWith('ex-ps-') && !id.startsWith('ex-icdl-'))
  );
}

/**
 * Copy a URL string cleanly to the user's clipboard with legacy fallback.
 */
export async function copyTextToClipboard(text) {
  const str = String(text || '');
  if (!str) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const el = document.createElement('textarea');
      el.value = str;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(el);
      return ok;
    }
  } catch {
    return false;
  }
  return false;
}
