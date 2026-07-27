import type { NextAuthConfig } from "next-auth";

/**
 * Configuração "edge-safe" do NextAuth: sem Prisma/bcrypt, usada pelo
 * middleware (Edge Runtime). A configuração completa (com Credentials
 * provider + Prisma Adapter) fica em src/lib/auth.ts, que roda em Node.js.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isOnLoginPage = request.nextUrl.pathname.startsWith("/login");

      if (isOnLoginPage) {
        return !isLoggedIn;
      }
      return isLoggedIn;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as import("@/generated/prisma/enums").UserRole;
      return session;
    },
  },
} satisfies NextAuthConfig;
