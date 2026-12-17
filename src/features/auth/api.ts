import { cloud } from "@/lib/supabase/client";

export const authModes = ["Sign in", "Register", "Reset password"] as const;
export type AuthMode = (typeof authModes)[number];
export async function submitAuth(
  action: AuthMode | "Set password",
  form: FormData,
): Promise<string> {
  if (!cloud) throw Error("Cloud access required.");
  const { auth } = cloud;
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const redirectTo = location.origin + "/login";
  if (action === "Reset password") {
    const { error } = await auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    return "Check your email for a reset link.";
  }
  if (password.length < 8) throw Error("Use at least 8 characters.");
  if (action === "Register") {
    const { error, data } = await auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
    return data.session ? "" : "Check your email to confirm your account.";
  }
  const { error } =
    action === "Set password"
      ? await auth.updateUser({ password })
      : await auth.signInWithPassword({ email, password });
  if (error) throw error;
  return "";
}
