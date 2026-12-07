"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type LoginState = { error?: string };

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: "Unable to sign in. Check your credentials and try again later." };
    throw error;
  }
}
