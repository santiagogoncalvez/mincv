import "server-only";

import { getCurrentUser, getServerSupabase } from "@/lib/supabase/server";
import type { ResumeData, SavedResume } from "@/lib/types";

type ResumeRow = {
  id: string;
  title: string;
  data: unknown;
  is_active: boolean;
  updated_at: string;
};

function toSavedResume(row: ResumeRow): SavedResume {
  return {
    id: row.id,
    title: row.title,
    data: row.data as ResumeData,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}

/** Devuelve los CV guardados del usuario autenticado, o [] si no hay sesión/config. */
export async function getUserResumes(): Promise<SavedResume[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await getServerSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("resumes")
    .select("id, title, data, is_active, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("[getUserResumes]", error.message);
    return [];
  }

  return (data ?? []).map((row) => toSavedResume(row as ResumeRow));
}
