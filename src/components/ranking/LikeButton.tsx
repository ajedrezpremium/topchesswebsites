"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { toggleLike } from "@/lib/actions/websites";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LikeButtonProps {
  websiteId: string;
  initialLikes?: number;
  locale: Locale;
  dict: Dictionary;
  compact?: boolean;
}

export function LikeButton({ websiteId, locale, dict, compact = false }: LikeButtonProps) {
  const [liked, setLiked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      const { data: userData } = await supabase.auth.getUser();
      if (!active) return;
      const user = userData.user;
      setLoggedIn(Boolean(user));
      if (!user) return;
      const { data } = await supabase.from("likes").select("website_id").eq("user_id", user.id).eq("website_id", websiteId).maybeSingle();
      if (active) setLiked(Boolean(data));
    }
    void load();
    return () => {
      active = false;
    };
  }, [websiteId]);

  async function onClick() {
    setPending(true);
    setMessage("");
    try {
      const result = await toggleLike(websiteId, locale);
      if (result.ok) {
        setLiked(Boolean(result.liked));
        setPopping(true);
        window.setTimeout(() => setPopping(false), 600);
      } else if (result.error === "login_required") {
        setMessage(dict.likes.loginRequired);
      } else if (result.error === "max_likes") {
        setMessage(`${dict.likes.maxReached} ${dict.likes.maxReachedHelp}`);
      } else if (result.error === "rate_limited") {
        setMessage(dict.likes.rateLimited);
      } else if (result.error === "email_not_confirmed") {
        setMessage(dict.likes.emailNotConfirmed);
      } else {
        setMessage(dict.likes.likeError + (result.message ? ` ${result.message}` : ""));
      }
    } catch {
      setMessage(dict.likes.likeError);
    } finally {
      setPending(false);
    }
  }

  const visibleLabel = liked ? dict.ranking.liked : dict.ranking.notLiked;
  return (
    <div className={cn("space-y-1", compact ? "" : "min-w-32")}>
      {loggedIn ? (
        <Button type="button" size={compact ? "sm" : "default"} variant={liked ? "default" : "outline"} onClick={() => void onClick()} disabled={pending} className={cn("gap-2", popping ? "piece-pop" : "")}>
          <Heart className={cn("h-4 w-4", liked ? "fill-current" : "")} aria-hidden="true" />
          <span className="sr-only">{visibleLabel}</span>
          <span aria-hidden="true">{visibleLabel}</span>
        </Button>
      ) : (
        <Button asChild size={compact ? "sm" : "default"} variant="outline" className="gap-2">
          <Link href={`/${locale}/auth`}>
            <Heart className="h-4 w-4" aria-hidden="true" />
            {dict.ranking.like}
          </Link>
        </Button>
      )}
      {message ? (
        <div className="max-w-48 text-xs text-destructive" role="alert">
          <p>{message}</p>
          {message.includes(dict.likes.maxReached) ? <p>{dict.likes.removeAnother}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
