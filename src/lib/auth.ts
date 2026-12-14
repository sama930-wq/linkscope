import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { rateLimit, clientIp } from "./rate-limit";

// Compared against when the email is unknown so responses take the same
// time as real password checks (blunts user-enumeration timing attacks).
const DUMMY_HASH = bcrypt.hashSync("linkscope-dummy-password-for-timing", 12);
import authConfig from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const ip = request ? clientIp(request as unknown as { headers: Headers }) : "unknown";
        const emailKey = parsed.data.email.toLowerCase();
        // Slow down credential stuffing: per-email and per-IP attempts.
        if (!(await rateLimit(`login:email:${emailKey}`, 5, 10 * 60 * 1000))) return null;
        if (!(await rateLimit(`login:ip:${ip}`, 30, 10 * 60 * 1000))) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        if (!user) {
          await bcrypt.compare(parsed.data.password, DUMMY_HASH).catch(() => {});
          return null;
        }
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        return { id: user.id, name: user.name, email: user.email, role: user.role, image: user.image ?? null };
      },
    }),
  ],
});
