import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js configuration (no database / bcrypt imports).
 * Used by the middleware and extended by `auth.ts` with the
 * Credentials provider, which needs Node.js APIs.
 */
// JWT cookies must stay small. Profile avatars are stored as data URLs in the
// database, so never copy those potentially large values into the auth cookie.
function getCookieSafeImage(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  return value.startsWith("https://") ? value : null;
}

export const authConfig = {
  pages: { signIn: "/login" },
  // Keep the user signed in for 30 days with Auth.js HttpOnly cookies.
  // Auth.js automatically enables Secure cookies on HTTPS deployments.
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  jwt: { maxAge: 30 * 24 * 60 * 60 },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role?: "USER" | "ADMIN" }).role ?? "USER";
        token.image = getCookieSafeImage((user as { image?: string | null }).image);
      }
      // Auth.js stores the provider image in `token.picture` by default.
      // Sanitize both standard and legacy image fields on every callback so a
      // previously-issued token cannot keep a large data URL in its cookie.
      token.picture = null;
      token.image = null;
      // Keep avatar data URLs out of JWT cookies; the profile endpoint reads them from the database.
      if (trigger === "update" && session && typeof session === "object") {
        if ("name" in session && typeof (session as { name?: unknown }).name === "string") {
          token.name = (session as { name: string }).name.slice(0, 60);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as "USER" | "ADMIN") ?? "USER";
        // Keep profile avatars out of the JWT/session cookie entirely.
      // The profile page reads the image directly from /api/me.
      session.user.image = null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
