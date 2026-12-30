"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  MessagesSquare,
  Waypoints,
  X,
} from "lucide-react";
import { briefingFlow, type FlowGroup } from "@/lib/briefing-flow";
import { CATEGORY_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";
import { SignalArtwork } from "./signal-artwork";

type MapItem = Pick<
  PublishedTrendItem,
  | "slug"
  | "title"
  | "oneLiner"
  | "primarySource"
  | "category"
  | "importanceScore"
  | "signalStrength"
  | "crossSourceCount"
> & { comments: number | null };

export function BriefingMap({ items }: { items: MapItem[] }) {
  const id = useId();
  const flow = useMemo(() => briefingFlow(items), [items]);
  const [filter, setFilter] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [byComments, setByComments] = useState(false);
  const order = items.map((_, i) => i);
  if (byComments) {
    order.sort((a, b) => (items[b].comments ?? -1) - (items[a].comments ?? -1));
  }
  const selected = flow.groups.find((group) => group.key === filter);
  const matches = selected?.indices ?? order;
  const position = Math.max(0, matches.indexOf(index));
  const rank = matches[position];
  const item = items[rank];
  if (!item) return null;
  if (items.length === 1) {
    return (
      <Link
        href={`#item-${item.slug}`}
        className="obs-panel-strong group grid items-center overflow-hidden rounded-3xl sm:grid-cols-[2fr_3fr]"
      >
        <SignalArtwork {...item} className="aspect-[24/11] w-full" />
        <div className="p-6">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">
            {SOURCE_META[item.primarySource].label} 1건 · 100% →{" "}
            {CATEGORY_META[item.category].label}
          </p>
          <h2 className="mt-3 text-xl font-bold">{item.title}</h2>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-cyan-700 dark:text-cyan-300">
            본문 보기 <ArrowDown className="size-4" />
          </span>
        </div>
      </Link>
    );
  }
  const peak = Math.max(0, ...items.map((entry) => entry.comments ?? 0));

  function select(group: FlowGroup) {
    if (filter === group.key) {
      setFilter(null);
    } else {
      setFilter(group.key);
      setIndex(group.indices[0]);
    }
  }

  function step(delta: number) {
    setIndex(matches[(position + delta + matches.length) % matches.length]);
  }

  return (
    <section
      id="signal-map"
      aria-label="브리핑 시그널 탐색"
      className="obs-panel-strong grid scroll-mt-20 overflow-hidden rounded-3xl lg:grid-cols-[1.65fr_1fr]"
    >
      <div className="flex min-w-0 flex-col p-4 pt-2 sm:px-7 sm:pt-3 sm:pb-4">
        <div className="flex items-center gap-3 whitespace-nowrap sm:gap-5 border-b border-[var(--border-hairline)]">
          {[
            { label: "시그널 맵", icon: Waypoints, comments: false },
            { label: "댓글 많은 순", icon: MessagesSquare, comments: true },
          ].map(({ label, icon: Icon, comments }) =>
            comments && !peak ? null : (
              <button
                key={label}
                type="button"
                aria-pressed={byComments === comments}
                onClick={() => {
                  setByComments(comments);
                  setFilter(null);
                  setIndex(comments ? items.findIndex((entry) => entry.comments === peak) : 0);
                }}
                className="flex min-h-11 cursor-pointer items-center gap-2 border-b-2 border-transparent text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] aria-pressed:border-cyan-400 aria-pressed:text-cyan-700 sm:min-h-12 sm:text-base dark:aria-pressed:text-cyan-300"
              >
                <Icon className="size-4 max-[365px]:hidden sm:size-5" />
                {label}
              </button>
            )
          )}
          <span className="ml-auto text-[13px] font-semibold text-[var(--ink-secondary)]">
            총 {items.length}건
          </span>
        </div>
        {byComments ? (
          <>
            <ol
              aria-label="시그널별 댓글 수"
              className="my-auto max-h-[280px] overflow-y-auto py-1 sm:max-h-[350px]"
            >
              {order.map((i) => {
                const { slug, title, comments } = items[i];
                return (
                  <li key={slug}>
                    <button
                      type="button"
                      aria-pressed={i === rank}
                      aria-controls={`${id}-preview`}
                      onClick={() => setIndex(i)}
                      className="relative flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-[13px] hover:bg-[var(--bg-subtle)] aria-pressed:bg-cyan-500/10 aria-pressed:font-semibold sm:gap-3 sm:text-sm lg:min-h-[34px]"
                    >
                      <span className="font-mono text-xs text-[var(--ink-secondary)]">
                        #{String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 truncate">{title}</span>
                      <span className="font-mono text-xs">
                        {comments == null ? "미집계" : comments.toLocaleString("ko-KR")}
                      </span>
                      <span
                        className="absolute inset-y-0.5 left-0 rounded-sm border-b-2 border-cyan-500/80 bg-cyan-500/10 dark:border-cyan-300/70"
                        style={{ width: `${((comments ?? 0) / peak) * 100}%` }}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              수집 시점의 댓글 수 합계입니다. 중복 토론은 제외했습니다.
            </p>
          </>
        ) : (
          <ChannelFlow
            id={id}
            flow={flow}
            rank={rank}
            total={items.length}
            selected={selected}
            select={select}
          />
        )}
      </div>

      <div
        id={`${id}-preview`}
        className="flex min-w-0 flex-col border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] lg:border-t-0 lg:border-l"
      >
        <div aria-live="polite" aria-atomic="true">
          <SignalArtwork
            {...item}
            className="float-right mt-5 mr-4 ml-3 max-[365px]:hidden aspect-[24/11] w-[30%] rounded-lg sm:mr-6 lg:float-none lg:m-0 lg:w-full lg:rounded-none"
          />
          <div className="px-4 pt-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[var(--ink-secondary)]">
              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                #{String(rank + 1).padStart(2, "0")}
              </span>
              {SOURCE_META[item.primarySource].label}
              <span aria-hidden="true">→</span>
              {CATEGORY_META[item.category].label}
            </div>
            <h3 className="mt-2.5 line-clamp-3 text-[17px] font-bold leading-snug tracking-tight lg:text-xl">
              <Link href={`#item-${item.slug}`} className="hover:text-[var(--accent-cyan)]">
                {item.title}
              </Link>
            </h3>
            <p className="mt-2 line-clamp-2 text-[14.5px] leading-relaxed text-[var(--ink-secondary)] lg:line-clamp-3">
              {item.oneLiner}
            </p>
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 p-4 sm:px-6">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              aria-label="이전 시그널"
              disabled={matches.length < 2}
              onClick={() => step(-1)}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:cursor-default disabled:opacity-30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-mono text-xs tabular-nums">
              {position + 1} / {matches.length}
            </span>
            <button
              type="button"
              aria-label="다음 시그널"
              disabled={matches.length < 2}
              onClick={() => step(1)}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] disabled:cursor-default disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <Link
            href={`#item-${item.slug}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-cyan-300 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-200"
          >
            본문 보기 <ArrowDown className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ChannelFlow({
  id,
  flow,
  rank,
  total,
  selected,
  select,
}: {
  id: string;
  flow: ReturnType<typeof briefingFlow>;
  rank: number;
  total: number;
  selected?: FlowGroup;
  select: (group: FlowGroup) => void;
}) {
  const { left, right, bands, groups } = flow;
  const [hover, setHover] = useState<string | null>(null);
  const highlighted = groups.find((group) => group.key === hover) ?? selected;

  function controls(group: FlowGroup) {
    return {
      "aria-pressed": selected?.key === group.key,
      "aria-controls": `${id}-preview`,
      onClick: () => select(group),
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") setHover(group.key);
      },
      onPointerLeave: () => setHover(null),
    };
  }

  return (
    <>
      <div className="mt-2 flex min-h-8 items-center justify-between gap-1 text-[13px] font-medium text-[var(--ink-secondary)]">
        <span className="shrink-0">대표 채널</span>
        {selected && (
          <button
            type="button"
            aria-label={`${selected.label} 필터 해제`}
            onClick={() => select(selected)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full bg-cyan-500/10 px-2.5 text-[12.5px] font-semibold text-cyan-700 hover:bg-cyan-500/20 sm:gap-2 sm:px-3 sm:text-[13px] dark:text-cyan-200"
          >
            {selected.label}
            <span className="max-sm:hidden">· {selected.indices.length}건</span>{" "}
            <X className="size-3.5 shrink-0" />
          </button>
        )}
        <span className="shrink-0">분야</span>
      </div>

      <div className="my-auto grid h-[280px] grid-cols-[23%_1fr_26%] sm:h-[320px] sm:grid-cols-[20%_1fr_20%]">
        <div className="relative">
          {left.map((node) => (
            <button
              key={node.key}
              type="button"
              {...controls(node)}
              aria-label={`${node.label} ${node.indices.length}건`}
              style={{ top: `${(node.y + node.height / 2) / 3.6}%` }}
              className="absolute right-0 flex min-h-9 w-full -translate-y-1/2 cursor-pointer flex-col items-end justify-center rounded-lg pr-2 text-[13px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] aria-pressed:bg-cyan-400/10 sm:pr-4 sm:text-sm"
            >
              <span className="max-sm:hidden">{node.label}</span>
              <span className="sm:hidden">{node.shortLabel}</span>
              <span className="mt-0.5 whitespace-nowrap text-[12px] font-normal tabular-nums text-[var(--ink-secondary)] sm:text-[12.5px]">
                {node.indices.length}건 · {Math.round((node.indices.length * 100) / total)}%
              </span>
            </button>
          ))}
        </div>

        <svg
          viewBox="0 0 480 360"
          preserveAspectRatio="none"
          role="group"
          aria-labelledby={`${id}-title ${id}-desc`}
          className="h-full min-h-0 w-full overflow-visible"
        >
          <title id={`${id}-title`}>대표 채널과 분야별 시그널 수</title>
          <desc id={`${id}-desc`}>
            선이 굵을수록 기사가 많습니다. 선을 선택하면 해당 기사만 미리 볼 수 있습니다.
          </desc>
          <defs>
            {bands.map((band) => (
              <linearGradient
                key={band.key}
                id={`${id}-${band.key}`}
                colorInterpolation="linearRGB"
              >
                <stop stopColor={band.source.color} />
                <stop offset="1" stopColor={band.category.color} />
              </linearGradient>
            ))}
          </defs>
          {bands.map((band) => {
            const active = band.indices.includes(rank);
            const lit = highlighted
              ? band.indices.some((i) => highlighted.indices.includes(i))
              : active;
            return (
              <path
                key={band.key}
                d={band.path}
                fill={`url(#${id}-${band.key})`}
                fillOpacity={lit ? 1 : highlighted ? 0.16 : 0.6}
                stroke={active ? "var(--ink-primary)" : "var(--bg-void)"}
                strokeOpacity={active ? 0.72 : 0.5}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer transition-[fill-opacity] focus-visible:stroke-[var(--ink-primary)] focus-visible:stroke-2 focus-visible:stroke-opacity-100 focus-visible:outline-none motion-reduce:transition-none"
                role="button"
                tabIndex={0}
                aria-label={`${band.label} ${band.indices.length}건`}
                {...controls(band)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    select(band);
                  }
                }}
              >
                <title>{`${band.label} · ${band.indices.length}건`}</title>
              </path>
            );
          })}
          {[left, right].map((nodes, side) =>
            nodes.map((node) => (
              <line
                key={node.key}
                x1={side * 480}
                x2={side * 480}
                y1={node.y}
                y2={node.y + node.height}
                stroke={node.color}
                strokeWidth={5}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            ))
          )}
        </svg>
        <div className="relative col-start-3">
          {right.map((node) => (
            <button
              key={node.key}
              type="button"
              {...controls(node)}
              style={{ top: `${(node.y + node.height / 2) / 3.6}%` }}
              className="absolute left-0 flex min-h-7 w-full -translate-y-1/2 cursor-pointer items-center justify-between rounded-lg pl-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-subtle)] aria-pressed:bg-cyan-400/10 sm:pl-4 sm:text-sm"
            >
              {node.label}
              <span className="font-mono text-[var(--ink-secondary)]">
                {node.indices.length}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
        채널, 분야, 연결선을 눌러 관련 기사를 살펴보세요.
      </p>
    </>
  );
}
