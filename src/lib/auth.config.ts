import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js configuration (no database / bcrypt imports).
 * Used by the middleware and extended by `auth.ts` with the
 * Credentials provider, which needs Node.js APIs.
 */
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
        token.image = (user as { image?: string | null }).image ?? null;
      }
      // Profile edits (e.g. avatar) pushed via `update()` from the client.
      if (trigger === "update" && session && typeof session === "object") {
        if ("image" in session) token.image = (session as { image?: string | null }).image ?? null;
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
        session.user.image = token.image ?? null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
