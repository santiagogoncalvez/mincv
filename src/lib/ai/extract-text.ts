import "server-only";

const MAX_FILE_BYTES = 1_500_000;
const MAX_TEXT_CHARS = 40_000;

export type ExtractResult =
  { ok: true; text: string } | { ok: false; error: string };

/** Extrae texto plano de .txt, .md, .pdf o .docx. Nunca ejecuta el archivo. */
export async function extractTextFromFile(file: File): Promise<ExtractResult> {
  if (file.size === 0) return { ok: false, error: "El archivo está vacío." };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "El archivo supera el límite de 1,5 MB." };
  }

  const name = file.name.toLowerCase();
  const isText =
    file.type === "text/plain" ||
    file.type === "text/markdown" ||
    name.endsWith(".txt") ||
    name.endsWith(".md");
  const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
  const isDocx =
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx");

  if (!isText && !isPdf && !isDocx) {
    return {
      ok: false,
      error: "Formato no admitido. Subí un archivo .txt, .pdf o .docx.",
    };
  }

  try {
    let text: string;

    if (isText) {
      text = await file.text();
    } else if (isPdf) {
      const { extractText } = await import("unpdf");
      const result = await extractText(
        new Uint8Array(await file.arrayBuffer()),
        { mergePages: true }
      );
      text = result.text;
    } else {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({
        arrayBuffer: await file.arrayBuffer(),
      });
      text = result.value;
    }

    const clean = [...text]
      .filter((char) => {
        const code = char.charCodeAt(0);
        return code >= 32 || code === 9 || code === 10 || code === 13;
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();

    if (clean.length < 20) {
      return {
        ok: false,
        error:
          "No pudimos leer suficiente texto del archivo. Si es un PDF escaneado, copiá el texto y pegalo directamente.",
      };
    }

    return { ok: true, text: clean.slice(0, MAX_TEXT_CHARS) };
  } catch {
    return {
      ok: false,
      error: "No pudimos leer el archivo. Probá con otro o pegá el texto.",
    };
  }
}
