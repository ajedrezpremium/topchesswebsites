"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithMagicLink, signInWithOAuth } from "@/lib/actions/auth";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";

export function AuthForm({ locale, dict, next }: { locale: Locale; dict: Dictionary; next?: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const nextPath = next?.startsWith(`/${locale}`) ? next : `/${locale}`;

  async function magic(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData();
    formData.set("email", email);
    formData.set("next", nextPath);
    const result = await signInWithMagicLink(formData, locale);
    setBusy(false);
    if (result.ok) setSent(true);
    else setError(result.error === "invalid_email" ? "Email no válido" : result.error ?? dict.auth.loginError);
  }

  return (
    <div className="space-y-5">
      <form onSubmit={(event) => void magic(event)} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="email">{dict.auth.email}</Label>
          <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{dict.auth.sendMagicLink}</Button>
      </form>
      {sent ? <p role="status" className="rounded-md border bg-muted p-3 text-sm">{dict.auth.magicLinkSent}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="relative my-4"><div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div><div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">OAuth</span></div></div>
      <div className="grid gap-2 sm:grid-cols-2">
        <form action={signInWithOAuth.bind(null, "google", locale, nextPath)}>
          <Button type="submit" variant="outline" className="w-full">{dict.auth.continueGoogle}</Button>
        </form>
        <form action={signInWithOAuth.bind(null, "github", locale, nextPath)}>
          <Button type="submit" variant="outline" className="w-full">{dict.auth.continueGithub}</Button>
        </form>
      </div>
    </div>
  );
}
