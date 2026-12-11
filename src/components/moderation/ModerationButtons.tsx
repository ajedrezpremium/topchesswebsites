"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { moderateWebsite, type ModerationAction } from "@/lib/actions/websites";
import type { Locale } from "@/lib/i18n/locales";

export function ModerationButtons({ websiteId, locale, actions }: { websiteId: string; locale: Locale; actions: Array<{ action: ModerationAction; label: string; variant?: "default" | "outline" | "destructive" }> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function run(action: ModerationAction) {
    setBusy(action);
    await moderateWebsite(websiteId, action, locale);
    setBusy(null);
    router.refresh();
  }
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((item) => (
        <Button key={item.action} type="button" size="sm" variant={item.variant ?? "outline"} disabled={Boolean(busy)} onClick={() => void run(item.action)}>
          {item.label}
        </Button>
      ))}
    </div>
  );
}
