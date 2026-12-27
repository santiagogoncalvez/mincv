import { RESUME_DATA } from "@/data/resume-data";
import { EditorClient } from "./components/editor-client";

export default function HomePage() {
  return <EditorClient initialData={RESUME_DATA} />;
}
