import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/form/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-12">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Ingresar</h1>
        <p className="text-sm text-muted-foreground">
          Abrí tu CV desde cualquier lugar.
        </p>
      </div>

      {configured ? (
        <AuthForm mode="login" />
      ) : (
        <p role="status" className="rounded-lg border p-4 text-sm">
          La base de datos todavía no está configurada. Mientras tanto podés
          editar tu CV y guardarlo en este dispositivo.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href="/registro" className="underline">
          Crear una cuenta
        </Link>
        <Link href="/editar" className="underline">
          Editar sin cuenta
        </Link>
      </div>
    </main>
  );
}
