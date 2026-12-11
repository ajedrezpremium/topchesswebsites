"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verifyWebsiteOwnership } from "@/lib/actions/websites";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import type { Website } from "@/lib/types";

export function VerificationInstructions({ website, locale, dict }: { website: Website; locale: Locale; dict: Dictionary }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const token = website.verification_token ?? "";
  const domain = website.domain || "tudominio";
  const meta = `<meta name="topchesswebsites" content="${token}">`;
  const wellKnown = `https://${domain}/.well-known/topchesswebsites.txt`;
  const dnsName = `_topchesswebsites.${domain}`;
  const dnsValue = `topchesswebsites-verification=${token}`;

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    setMessage(dict.common.copied);
  }

  async function verify() {
    setBusy(true);
    setMessage("");
    setError("");
    const result = await verifyWebsiteOwnership(website.id, locale);
    setBusy(false);
    if (result.ok) {
      setMessage(dict.owner.verified + (result.message ? ` (${result.message})` : ""));
      router.refresh();
    } else {
      setError(result.message ?? result.error ?? dict.owner.saveError);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">{dict.owner.verify}</h3>
        <p className="text-sm text-muted-foreground">{website.verified ? dict.owner.verified : dict.owner.unverified}</p>
        <p className="mt-1 text-xs text-muted-foreground">{dict.owner.verifyHelp}</p>
      </div>
      <div className="rounded-md bg-muted p-3">
        <div className="text-xs font-medium text-muted-foreground">{dict.owner.token}</div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <code className="break-all text-sm">{token}</code>
          <Button type="button" size="sm" variant="ghost" onClick={() => void copy(token)} aria-label={dict.common.copy}><Copy className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="space-y-3 text-sm">
        <div>
          <div className="font-medium">{dict.owner.verifyMeta}</div>
          <p className="text-muted-foreground">{dict.owner.verifyMetaHelp.replace("TOKEN", token)}</p>
          <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">{meta}</pre>
          <Button className="mt-1" type="button" size="sm" variant="ghost" onClick={() => void copy(meta)}><Check className="h-4 w-4" /></Button>
        </div>
        <div>
          <div className="font-medium">{dict.owner.verifyWellKnown}</div>
          <p className="text-muted-foreground">{dict.owner.verifyWellKnownHelp}</p>
          <code className="block break-all rounded bg-muted p-2 text-xs">{wellKnown}</code>
          <p className="mt-1 text-xs text-muted-foreground">Content: <code>{token}</code></p>
        </div>
        <div>
          <div className="font-medium">{dict.owner.verifyDns}</div>
          <p className="text-muted-foreground">{dict.owner.verifyDnsHelp.replace("_topchesswebsites.tudominio", dnsName).replace("TOKEN", token)}</p>
          <code className="block break-all rounded bg-muted p-2 text-xs">{dnsName} TXT {dnsValue}</code>
        </div>
      </div>
      <Button type="button" onClick={() => void verify()} disabled={busy || !token}>{busy ? dict.agent.thinking : dict.owner.verify}</Button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
