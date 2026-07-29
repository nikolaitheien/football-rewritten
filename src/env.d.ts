declare namespace App {
  interface Locals {
    isAdmin: boolean;
    /** Per-request CSP nonce — see src/middleware.ts. */
    cspNonce: string;
  }

  interface SessionData {
    admin: {
      authenticatedAt: number;
      email?: string;
    };
  }
}
