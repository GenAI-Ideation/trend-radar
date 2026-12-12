import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { EDITION_SLOTS, formatCoordinateDate } from "@/lib/constants";
import { getHomePageData } from "@/lib/queries";
import { ConvergenceSpotlight } from "@/components/convergence-spotlight";
import { EmptyEditionState } from "@/components/empty-edition-state";
import { HeroStage } from "@/components/hero-stage";
import { SignalTicker } from "@/components/signal-ticker";
import { TrendExplorer } from "@/components/trend-explorer";

export const revalidate = 300;

export default async function HomePage() {
  const data = await getHomePageData();

  if (!data.latestBriefing) {
    return <EmptyEditionState dbConfigured={data.dbConfigured} />;
  }

  const { latestBriefing, latestItems, radarItems, recentBriefings } = data;
  const heroItems = latestItems.length > 0 ? latestItems : radarItems.slice(0, 12);

  return (
    <div className="space-y-12">
      {/* Live Telemetry Signal Ticker */}
      <SignalTicker items={heroItems} />

      {/* Monumental Opening Presentation Stage + Interactive Orbital Signal Radar */}
      <HeroStage briefing={latestBriefing} items={heroItems} />

      {/* Asymmetric Cross-Channel Convergence Spotlight */}
      <ConvergenceSpotlight items={heroItems} />

      {/* Signal Velocity Telemetry + Interactive Command Radar Explorer */}
      <TrendExplorer initialItems={radarItems} />

      {/* Recent Editions Temporal Strip */}
      {recentBriefings.length > 0 && (
        <section aria-label="최근 발행 에디션" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
                Recent Transmissions
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                최근 발행 에디션
              </h2>
            </div>
            <Link
              href="/archive"
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
            >
              <span>전체 타임라인</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentBriefings.map((edition) => {
              const slotMeta =
                EDITION_SLOTS[edition.editionSlot] ?? EDITION_SLOTS.special;
              return (
                <Link
                  key={edition.id}
                  href={`/briefings/${edition.slug}`}
                  className="obs-panel group flex flex-col justify-between rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50 hover:shadow-[0_14px_40px_-24px_rgba(34,211,238,0.45)]"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1.5 text-cyan-600 dark:text-cyan-300">
                        <Calendar className="h-3 w-3" />
                        {formatCoordinateDate(edition.editionDate)} · {slotMeta.code}
                      </span>
                      <span>{edition.itemCount} SIGNALS</span>
                    </div>
                    <h3 className="mt-2.5 break-keep text-sm font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                      {edition.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {edition.subtitle}
                    </p>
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
