import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/db";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const db = await connectToDatabase();
        const user = await db.connection.db!.collection("users").findOne({
          email: credentials.email,
        });

        if (!user) return null;

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password as string
        );

        if (!isValid) return null;

        return {
          id: user._id.toString(),
          email: user.email as string,
          name: user.name as string,
          role: user.role as string,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as unknown as { role: string }).role;
        token.roleCheckedAt = Date.now();
        token.sub = user.id;
      }

      // Periodically revalidate admin role from DB to revoke demoted/deleted users.
      const checkedAt = typeof token.roleCheckedAt === "number" ? token.roleCheckedAt : 0;
      const shouldRecheck = !user && token.sub && Date.now() - checkedAt > 10 * 60 * 1000;
      if (shouldRecheck) {
        try {
          const db = await connectToDatabase();
          const mongoose = (await import("mongoose")).default;
          const dbUser = await db.connection.db!.collection("users").findOne(
            { _id: new mongoose.Types.ObjectId(token.sub as string) },
            { projection: { role: 1 } }
          );
          if (!dbUser || (dbUser.role !== "owner" && dbUser.role !== "staff")) {
            token.role = undefined;
          } else {
            token.role = dbUser.role as string;
          }
          token.roleCheckedAt = Date.now();
        } catch {
          // On transient DB errors, keep existing token but retry on next check window.
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role = token.role as string | undefined;
        (session.user as { id?: string }).id = token.sub as string;
      }
      return session;
    },
  },
});
