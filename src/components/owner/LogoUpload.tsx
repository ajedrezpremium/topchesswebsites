"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadWebsiteLogo } from "@/lib/actions/websites";
import type { Locale } from "@/lib/i18n/locales";

export function LogoUpload({ websiteId, locale, label, currentLogo }: { websiteId: string; locale: Locale; label: string; currentLogo?: string | null }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    const formData = new FormData();
    formData.set("logo", file);
    const result = await uploadWebsiteLogo(websiteId, formData, locale);
    setBusy(false);
    if (!result.ok) setError(result.error ?? "error");
    else {
      setFile(null);
      router.refresh();
    }
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-3">
      {currentLogo ? <Image src={currentLogo} alt="" width={64} height={64} className="h-16 w-16 rounded-md object-contain" /> : null}
      <Input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      <Button type="submit" size="sm" disabled={!file || busy}>{label}</Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
