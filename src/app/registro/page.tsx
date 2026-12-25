import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/form/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-12">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Crear cuenta</h1>
        <p className="text-sm text-muted-foreground">
          Guardá tu currículum y abrilo desde cualquier dispositivo.
        </p>
      </div>

      {configured ? (
        <AuthForm mode="signup" />
      ) : (
        <p role="status" className="rounded-lg border p-4 text-sm">
          La base de datos todavía no está configurada. Mientras tanto podés
          editar tu CV y guardarlo en este dispositivo.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href="/ingresar" className="underline">
          Ya tengo cuenta
        </Link>
        <Link href="/editar" className="underline">
          Editar sin cuenta
        </Link>
      </div>
    </main>
  );
}
