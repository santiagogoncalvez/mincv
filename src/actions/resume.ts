"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyError, logServerError } from "@/lib/api-error";
import { normalizeResume, resumeSchema } from "@/lib/resume-schema";
import { getCurrentUser, getServerSupabase } from "@/lib/supabase/server";
import type { ResumeData } from "@/lib/types";

export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string };

const saveSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Poné un nombre a esta versión").max(80),
  data: resumeSchema,
});

export async function saveResumeAction(input: {
  id?: string;
  title: string;
  data: ResumeData;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Ingresá para guardar en la nube." };

    const supabase = await getServerSupabase();
    if (!supabase) {
      return {
        ok: false,
        error: "La base de datos todavía no está configurada.",
      };
    }

    const parsed = saveSchema.safeParse(input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        ok: false,
        error: `${issue.path.join(".") || "Datos"}: ${issue.message}`,
      };
    }

    const payload = {
      title: parsed.data.title,
      data: normalizeResume(parsed.data.data),
      updated_at: new Date().toISOString(),
    };

    if (!parsed.data.id) {
      // Una versión nueva pasa a ser la activa.
      const { error: deactivateError } = await supabase
        .from("resumes")
        .update({ is_active: false })
        .eq("user_id", user.id)
        .eq("is_active", true);
      if (deactivateError) throw deactivateError;

      const { data, error } = await supabase
        .from("resumes")
        .insert({ ...payload, user_id: user.id, is_active: false })
        .select("id")
        .single();
      if (error) throw error;

      const { error: activateError } = await supabase
        .from("resumes")
        .update({ is_active: true })
        .eq("id", data.id)
        .eq("user_id", user.id);
      if (activateError) throw activateError;

      revalidatePath("/");
      revalidatePath("/editar");
      return { ok: true, data: { id: data.id } };
    }

    // Si es una edición, verificamos propiedad en la misma consulta (RLS + user_id).
    const { data, error } = await supabase
      .from("resumes")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("user_id", user.id)
      .select("id")
      .single();
    if (error) {
      if (error.code === "PGRST116") {
        return { ok: false, error: "No encontramos esa versión de tu CV." };
      }
      throw error;
    }

    revalidatePath("/");
    revalidatePath("/editar");
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logServerError("saveResumeAction", error);
    return { ok: false, error: friendlyError(error) };
  }
}

export async function deleteResumeAction(id: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Ingresá para eliminar versiones." };
    const supabase = await getServerSupabase();
    if (!supabase) {
      return {
        ok: false,
        error: "La base de datos todavía no está configurada.",
      };
    }
    if (!z.string().uuid().safeParse(id).success) {
      return { ok: false, error: "Identificador inválido." };
    }

    const { error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw error;

    revalidatePath("/");
    revalidatePath("/editar");
    return { ok: true, data: undefined };
  } catch (error) {
    logServerError("deleteResumeAction", error);
    return { ok: false, error: friendlyError(error) };
  }
}

export async function activateResumeAction(id: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "Ingresá para elegir una versión." };
    const supabase = await getServerSupabase();
    if (!supabase) {
      return {
        ok: false,
        error: "La base de datos todavía no está configurada.",
      };
    }
    if (!z.string().uuid().safeParse(id).success) {
      return { ok: false, error: "Identificador inválido." };
    }

    // El trigger desactiva las demás versiones del usuario.
    const { error } = await supabase
      .from("resumes")
      .update({ is_active: true })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw error;

    revalidatePath("/");
    revalidatePath("/editar");
    return { ok: true, data: undefined };
  } catch (error) {
    logServerError("activateResumeAction", error);
    return { ok: false, error: friendlyError(error) };
  }
}
