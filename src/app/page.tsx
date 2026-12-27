import Link from "next/link";
import { LabLinks } from "@/components/lab-links";
import { ArrowRight, Calendar } from "lucide-react";
import { getEditionSlot, formatKoreanDate } from "@/lib/constants";
import { getPublicTelegramUrl } from "@/lib/notifications";
import { getHomePageData } from "@/lib/queries";
import { ConvergenceSpotlight } from "@/components/convergence-spotlight";
import { EmptyEditionState } from "@/components/empty-edition-state";
import { HeroStage } from "@/components/hero-stage";
import { AdSlot } from "@/components/monetize/ad-slot";
import { SignalTicker } from "@/components/signal-ticker";
import { SubscribeBanner } from "@/components/subscribe-banner";
import { TrendExplorer } from "@/components/trend-explorer";

export const revalidate = 3600;

export default async function HomePage() {
  const data = await getHomePageData();

  if (!data.latestBriefing) {
    return <EmptyEditionState dbConfigured={data.dbConfigured} />;
  }

  const { latestBriefing, latestItems, radarItems, recentBriefings } = data;
  const heroItems = latestItems.length > 0 ? latestItems : radarItems.slice(0, 12);
  const previousEditions = recentBriefings.filter(
    (b) => b.slug !== latestBriefing.slug
  );

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* Whisper-Clean Live Signal Stream */}
      <SignalTicker items={heroItems} />

      {/* Keynote Opening Hero + Interactive Orbital Signal Radar */}
      <HeroStage briefing={latestBriefing} items={heroItems} />

      <LabLinks />

      {/* Top 3 Supernova Bento Spotlight */}
      <ConvergenceSpotlight items={heroItems} />

      {/* Visual Signal Spectrum + Interactive Card/List Explorer + Quick-Read Drawer */}
      <TrendExplorer initialItems={radarItems} />

      {/* Optional Web AdSense Placement (renders null unless client & slot IDs are configured) */}
      <AdSlot placement="home" format="horizontal" />

      {/* Email (Resend) & Telegram Auto-Briefing Subscription */}
      <SubscribeBanner telegramUrl={getPublicTelegramUrl()} />

      {/* Previous Editions Strip (Only shown when past editions exist to avoid duplication) */}
      {previousEditions.length > 0 && (
        <section aria-label="이전 발행 에디션" className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
              이전 에디션
            </h2>
            <Link
              href="/archive"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
            >
              <span>전체 아카이브</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previousEditions.slice(0, 3).map((edition) => {
              const slotMeta = getEditionSlot(edition.editionSlot);
              return (
                <Link
                  key={edition.id}
                  href={`/briefings/${edition.slug}`}
                  className="obs-panel group flex flex-col justify-between rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-mono text-cyan-600 dark:text-cyan-300">
                        <Calendar className="h-3 w-3" />
                        {formatKoreanDate(edition.editionDate)} · {slotMeta.shortLabel}
                      </span>
                      <span className="font-mono">{edition.itemCount}건</span>
                    </div>
                    <h3 className="line-clamp-2 break-keep text-sm font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                      {edition.title}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
