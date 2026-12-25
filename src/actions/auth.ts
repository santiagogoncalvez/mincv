"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { friendlyError, logServerError } from "@/lib/api-error";
import { type FormState, fieldErrorsFromZod } from "@/lib/form-state";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

const credentialsSchema = z.object({
  email: z.email("Escribí un correo válido (ej: nombre@correo.com)"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});

const signUpSchema = credentialsSchema
  .extend({
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export async function signInAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const fields = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
  const parsed = credentialsSchema.safeParse(fields);

  if (!parsed.success) {
    return {
      fieldErrors: fieldErrorsFromZod(parsed.error),
      message: "Revisá los campos marcados.",
      data: { email: fields.email },
      timestamp: Date.now(),
    };
  }

  const supabase = await getServerSupabase();
  if (!supabase) {
    return {
      message: "La base de datos todavía no está configurada.",
      timestamp: Date.now(),
    };
  }

  try {
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) throw error;
  } catch (error) {
    logServerError("signInAction", error);
    return { message: friendlyError(error), timestamp: Date.now() };
  }

  redirect("/editar");
}

export async function signUpAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const fields = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };
  const parsed = signUpSchema.safeParse(fields);

  if (!parsed.success) {
    return {
      fieldErrors: fieldErrorsFromZod(parsed.error),
      message: "Revisá los campos marcados.",
      data: { email: fields.email },
      timestamp: Date.now(),
    };
  }

  const supabase = await getServerSupabase();
  if (!supabase) {
    return {
      message: "La base de datos todavía no está configurada.",
      timestamp: Date.now(),
    };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error) throw error;
    // Si Supabase exige confirmación de correo, la sesión viene vacía.
    if (!data.session) {
      return {
        success: true,
        message:
          "Te enviamos un correo para confirmar tu cuenta. Después podés ingresar.",
        timestamp: Date.now(),
      };
    }
  } catch (error) {
    logServerError("signUpAction", error);
    return { message: friendlyError(error), timestamp: Date.now() };
  }

  redirect("/editar");
}

export async function signOutAction(): Promise<void> {
  if (!getSupabaseConfig()) redirect("/");
  const supabase = await getServerSupabase();
  await supabase?.auth.signOut();
  redirect("/");
}
