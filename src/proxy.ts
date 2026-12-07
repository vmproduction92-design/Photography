import { NextResponse } from "next/server";
import { auth } from "./auth";
import { connectMongoDB } from "./lib/db/mongodb";
import { Admin } from "./models/Admin";
import { isValidObjectId } from "mongoose";

export const proxy = auth(async (request) => {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const id = request.auth?.user?.id;
  let authorized = false;
  if (id && isValidObjectId(id)) {
    await connectMongoDB();
    authorized = !!await Admin.exists({ _id: id, isActive: true, role: "admin" });
  }
  if (authorized) return NextResponse.next();
  if (pathname.startsWith("/api/admin")) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/admin/login", request.url));
});

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
