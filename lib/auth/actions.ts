"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CHILD_MODE_COOKIE } from "@/lib/child/child-mode-session";
import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/env";

export async function signInWithEmail(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/parent");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: loginErrorMessage(error.message) };
  }

  redirect(next.startsWith("/") ? next : "/parent");
}

function loginErrorMessage(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak cocok.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk, lalu coba lagi.";
  }
  if (normalized.includes("too many requests") || normalized.includes("rate limit")) {
    return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
  }
  return "Tidak bisa masuk. Periksa email dan kata sandi, lalu coba lagi.";
}

export async function signUpWithEmail(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${getAppUrl()}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/onboarding");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const cookieStore = await cookies();
  cookieStore.delete(CHILD_MODE_COOKIE);
  redirect("/login");
}
