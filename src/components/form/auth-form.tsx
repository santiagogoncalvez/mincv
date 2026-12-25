"use client";

import { useActionState } from "react";
import { signInAction, signUpAction } from "@/actions/auth";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import type { FormState } from "@/lib/form-state";

const INITIAL_STATE: FormState = {};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} noValidate={true} className="space-y-4">
      <fieldset disabled={isPending} className="space-y-4">
        <Field>
          <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={
              typeof state.data?.email === "string" ? state.data.email : ""
            }
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            required={true}
          />
          <FieldError id="email-error" error={errors.email} />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
            required={true}
          />
          <FieldError id="password-error" error={errors.password} />
        </Field>

        {mode === "signup" && (
          <Field>
            <FieldLabel htmlFor="confirmPassword">
              Repetí la contraseña
            </FieldLabel>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword ? "confirmPassword-error" : undefined
              }
              required={true}
            />
            <FieldError
              id="confirmPassword-error"
              error={errors.confirmPassword}
            />
          </Field>
        )}
      </fieldset>

      {state.success && state.message && (
        <p role="status" className="text-sm text-foreground">
          {state.message}
        </p>
      )}
      {state.message && !state.success && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      )}

      <SubmitButton
        loading={isPending}
        text={mode === "login" ? "Ingresar" : "Crear cuenta"}
        loadingText={mode === "login" ? "Ingresando…" : "Creando cuenta…"}
        className="w-full"
      />
    </form>
  );
}
