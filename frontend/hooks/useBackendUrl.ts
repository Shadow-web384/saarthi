'use client';
import { useState } from 'react';

/**
 * Same-origin Next.js API base. All `${backendUrl}/optimize`, `/forecast`,
 * `/risk`, `/ports`, `/contracts`, `/alerts` calls hit the built-in route handlers.
 */
export function useBackendUrl(defaultUrl = '/api') {
  const [backendUrl] = useState(() => defaultUrl);
  return backendUrl;
}

// ---------------------------------------------------------------------------
// OLD LOCAL BACKEND CODE kept as commented code (not active code).
// It called http://localhost:8000 and failed when the local backend was off.
// ---------------------------------------------------------------------------
// function resolveBackendUrl(defaultUrl: string) {
//   if (typeof window !== 'undefined') {
//     const origin = window.location.origin;
//     // Sandbox preview hosts are https://{port}-{sandboxId}.e2b.app — remap the
//     // port segment to the backend's port (8000), whatever port we run on.
//     const m = origin.match(/^https?:\/\/(\d+)-([^/]+)/);
//     if (m) {
//       return `${origin.split('//')[0]}//8000-${m[2]}`;
//     }
//   }
//   return defaultUrl;
// }
//
// export function useBackendUrl(defaultUrl = 'http://localhost:8000') {
//   // Compute once during the first client render (the rewrite is stable per
//   // origin) so pages do NOT fetch twice on mount with the old
//   // "initial default URL, then rewritten URL" two-phase behavior.
//   const [backendUrl] = useState(() => resolveBackendUrl(defaultUrl));
//   return backendUrl;
// }
