import Link from "next/link";
import { ArrowUpRight, MessageSquare, Sparkles, TrendingUp } from "lucide-react";
import type { PublishedTrendItem } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  ImportanceMeter,
  SignalBadge,
  SourceBadge,
} from "./badges";

export function TrendCard({
  item,
  rank,
  compact = false,
}: {
  item: PublishedTrendItem;
  rank?: number;
  compact?: boolean;
}) {
  const uniqueSources = item.sources.length
    ? item.sources
    : [{ platform: item.primarySource, url: item.primaryUrl }];

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DE] bg-white p-5 transition-all hover:border-[#CFCBC2] hover:shadow-[0_6px_24px_-12px_rgba(17,19,24,0.14)] dark:border-[#252A35] dark:bg-[#15181F] dark:hover:border-[#3A4254]">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeof rank === "number" && (
              <span className="mr-0.5 font-mono text-xs font-semibold text-[#787E8C] dark:text-[#7E8594]">
                #{String(rank).padStart(2, "0")}
              </span>
            )}
            <SignalBadge signal={item.signalStrength} />
            <CategoryBadge category={item.category} />
            <CrossChannelBadge count={item.crossSourceCount} />
          </div>
          <ImportanceMeter score={item.importanceScore} />
        </div>

        <Link href={`/trends/${item.slug}`} className="block">
          <h3 className="break-keep text-[17px] font-bold leading-snug tracking-tight text-[#111318] transition-colors group-hover:text-[#0D7A5F] dark:text-[#F3F2EE] dark:group-hover:text-emerald-400">
            {item.title}
          </h3>
        </Link>

        {item.originalTitle && !compact && (
          <p className="mt-1 truncate font-mono text-[11px] text-[#787E8C] dark:text-[#7E8594]">
            {item.originalTitle}
          </p>
        )}

        <p className="mt-2.5 break-keep text-sm leading-relaxed text-[#525866] dark:text-[#ADB3BF]">
          {item.oneLiner}
        </p>

        {!compact && item.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="font-mono text-[11px] text-[#787E8C] dark:text-[#8B92A1]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EEE8] pt-3.5 dark:border-[#222733]">
        <div className="flex flex-wrap items-center gap-2">
          {uniqueSources.slice(0, 3).map((src, idx) => (
            <span
              key={`${src.platform}-${idx}`}
              className="inline-flex items-center gap-1.5"
            >
              <SourceBadge source={src.platform} compact={uniqueSources.length > 2} />
              {(typeof src.points === "number" ||
                typeof src.comments === "number") && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#787E8C] dark:text-[#8B92A1]">
                  {typeof src.points === "number" && (
                    <span className="inline-flex items-center gap-0.5">
                      <TrendingUp className="h-3 w-3" />
                      {src.points}
                    </span>
                  )}
                  {typeof src.comments === "number" && (
                    <span className="inline-flex items-center gap-0.5">
                      <MessageSquare className="h-3 w-3" />
                      {src.comments}
                    </span>
                  )}
                </span>
              )}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <Link
            href={`/trends/${item.slug}`}
            className="inline-flex items-center gap-1 text-[#0D7A5F] transition-colors hover:underline dark:text-emerald-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>심층 분석</span>
          </Link>
          <a
            href={item.primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#525866] transition-colors hover:text-[#111318] dark:text-[#9AA0AC] dark:hover:text-white"
          >
            <span>원문</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
