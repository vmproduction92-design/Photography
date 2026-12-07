"use server";

import { signOut } from "@/auth";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { redirect } from "next/navigation";

export async function logout() {
  if (!await getActiveAdmin()) redirect("/admin/login");
  await signOut({ redirectTo: "/admin/login" });
}
