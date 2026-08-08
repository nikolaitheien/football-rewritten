declare namespace App {
  interface Locals {
    isAdmin: boolean;
    /** Per-request CSP nonce — see src/middleware.ts. */
    cspNonce: string;
    /**
     * The Worker's ExecutionContext, injected by @astrojs/cloudflare but not
     * typed by it — see node_modules/@astrojs/cloudflare's cf-helpers.js.
     * Needed for waitUntil (e.g. writing to the edge cache without
     * delaying the response).
     */
    cfContext: ExecutionContext;
  }

  interface SessionData {
    admin: {
      authenticatedAt: number;
      email?: string;
    };
  }
}
