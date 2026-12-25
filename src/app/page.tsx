import { RESUME_DATA } from "@/data/resume-data";
import { getUserResumes } from "@/lib/resumes";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUser } from "@/lib/supabase/server";
import { EditorClient } from "./components/editor-client";

export default async function HomePage() {
  const [user, savedResumes] = await Promise.all([
    getCurrentUser(),
    getUserResumes(),
  ]);

  return (
    <EditorClient
      initialData={RESUME_DATA}
      savedResumes={savedResumes}
      userEmail={user?.email ?? null}
      supabaseReady={isSupabaseConfigured()}
    />
  );
}
