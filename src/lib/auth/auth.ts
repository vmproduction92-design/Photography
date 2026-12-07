import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectMongoDB } from "../db/mongodb";
import { Admin } from "../../models/Admin";
import { loginSchema } from "../../validators/auth.schema";
import { allowLoginAttempt } from "./rateLimit";

const DUMMY_HASH = "$2b$12$psRdI5VDjOoMO.RTFoncwuYISs.pdpRNpqZB5do52Ze2yl8ObAixq";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  useSecureCookies: process.env.NODE_ENV === "production",
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [Credentials({
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(credentials, request) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) return null;
      await connectMongoDB();
      if (!await allowLoginAttempt(parsed.data.email, request)) return null;
      const admin = await Admin.findOne({ email: parsed.data.email }).select("+passwordHash").exec();
      const validPassword = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? DUMMY_HASH);
      if (!admin || !validPassword || !admin.isActive || admin.role !== "admin") return null;
      const updated = await Admin.updateOne({ _id: admin._id, isActive: true, role: "admin" }, { $set: { lastLoginAt: new Date() } });
      if (!updated.matchedCount) return null;
      return { id: admin._id.toString(), email: admin.email };
    },
  })],
  callbacks: {
    session({ session, token }) {
      if (session.user && typeof token.sub === "string") session.user.id = token.sub;
      return session;
    },
  },
});
