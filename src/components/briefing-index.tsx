"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUp, ListOrdered } from "lucide-react";

export function BriefingIndex({ chapters }: { chapters: { slug: string; title: string }[] }) {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const articles = chapters.map(({ slug }) => document.getElementById(`item-${slug}`));
    function update() {
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const line = Math.max(160, window.innerHeight * 0.35);
      const index = articles.findLastIndex(
        (article) => article && article.getBoundingClientRect().top <= line
      );
      setCurrent(atEnd ? articles.length - 1 : Math.max(0, index));
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [chapters]);

  useEffect(() => {
    const rail = list.current;
    const row = rail?.children[current] as HTMLElement | undefined;
    if (!rail || !row) return;
    if (
      row.offsetTop < rail.scrollTop ||
      row.offsetTop + row.offsetHeight > rail.scrollTop + rail.clientHeight
    ) {
      rail.scrollTop = row.offsetTop - rail.clientHeight / 2;
    }
  }, [current]);

  return (
    <nav
      aria-label="브리핑 목차"
      className="sticky top-15 z-10 flex min-w-0 items-center gap-3 self-start rounded-xl border border-[var(--border-hairline)] bg-white p-2 lg:top-20 lg:block lg:rounded-2xl lg:p-4 dark:bg-[#0c1222]"
    >
      <div className="flex shrink-0 items-center gap-2 text-[15px] font-bold lg:mb-3">
        <ListOrdered className="size-4.5 text-[var(--accent-cyan)]" />
        <span className="hidden lg:inline">전체 시그널</span>
        <span className="font-mono text-[13px] text-[var(--ink-secondary)]">
          {current + 1}/{chapters.length}
        </span>
      </div>
      <select
        className="h-10 min-w-0 flex-1 truncate text-sm font-semibold lg:hidden"
        aria-label="시그널로 이동"
        value={chapters[current]?.slug}
        onChange={(e) => {
          router.push(`#item-${e.target.value}`);
        }}
      >
        {chapters.map(({ slug, title }) => (
          <option key={slug} value={slug}>
            {title}
          </option>
        ))}
      </select>
      <ol
        ref={list}
        className="relative hidden max-h-[calc(100dvh-14rem)] space-y-1 overflow-y-auto lg:block"
      >
        {chapters.map(({ slug, title }, i) => (
          <li key={slug}>
            <Link
              href={`#item-${slug}`}
              aria-current={i === current ? "location" : undefined}
              className="flex gap-2.5 rounded-lg p-2.5 text-[14px] leading-relaxed text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] aria-[current=location]:bg-cyan-500/10 aria-[current=location]:font-semibold aria-[current=location]:text-cyan-700 dark:aria-[current=location]:text-cyan-200"
            >
              <span className="shrink-0 font-mono">{String(i + 1).padStart(2, "0")}</span>
              <span className="line-clamp-2">{title}</span>
            </Link>
          </li>
        ))}
      </ol>
      <Link
        href="#signal-map"
        aria-label="시그널 맵으로 돌아가기"
        className="flex size-10 shrink-0 items-center justify-center gap-1.5 text-[13.5px] font-semibold text-cyan-700 hover:underline lg:mt-3 lg:h-auto lg:w-full lg:border-t lg:border-[var(--border-hairline)] lg:pt-4 dark:text-cyan-300"
      >
        <ArrowUp className="size-4" />
        <span className="hidden lg:inline">시그널 맵으로</span>
      </Link>
    </nav>
  );
}
