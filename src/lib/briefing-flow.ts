import { CATEGORY_META, SOURCE_META } from "./constants";
import type { PublishedTrendItem } from "./queries";
import type { TrendSourceLink } from "@/db/schema";

export function countComments(sources: TrendSourceLink[]) {
  const threads = new Map<string, number>();
  for (const source of sources) {
    if (source.comments == null) continue;
    const url = source.discussionUrl || source.url;
    threads.set(url, Math.max(threads.get(url) ?? 0, source.comments));
  }
  if (!threads.size) return null;
  return [...threads.values()].reduce((sum, count) => sum + count, 0);
}

type Signal = Pick<PublishedTrendItem, "primarySource" | "category">;

export interface FlowGroup {
  key: string;
  label: string;
  indices: number[];
}

// Lay both columns out in the same 360-unit space. Each story contributes
// exactly one unit of weight, even when several sources covered it.
export function briefingFlow(items: Signal[]) {
  const indices = items.map((_, index) => index);
  const sources = [...new Set(items.map((item) => item.primarySource))]
    .map((key) => ({
      key,
      ...SOURCE_META[key],
      indices: indices.filter((i) => items[i].primarySource === key),
    }))
    .sort((a, b) => b.indices.length - a.indices.length);

  // Place topics near their contributing channels to reduce crossings.
  const categories = [...new Set(items.map((item) => item.category))]
    .map((key) => {
      const members = indices.filter((i) => items[i].category === key);
      const positions = members.map((i) =>
        sources.findIndex((source) => source.key === items[i].primarySource)
      );
      return {
        key,
        ...CATEGORY_META[key],
        indices: members,
        order: positions.reduce((sum, pos) => sum + pos, 0) / members.length,
      };
    })
    .sort((a, b) => a.order - b.order);

  const unit = Math.min(48, 160 / Math.max(1, items.length));
  function position<T extends FlowGroup>(groups: T[]) {
    const gap = (360 - unit * items.length) / Math.max(1, groups.length);
    let y = gap / 2;
    return groups.map((group) => {
      const height = group.indices.length * unit;
      const node = { ...group, y, height, offset: y };
      y += height + gap;
      return node;
    });
  }

  const left = position(sources);
  const right = position(categories);
  const bands = left.flatMap((source) =>
    right.flatMap((category) => {
      const members = source.indices.filter((i) => items[i].category === category.key);
      if (!members.length) return [];

      const height = members.length * unit;
      const start = source.offset;
      const end = category.offset;
      source.offset += height;
      category.offset += height;
      return [
        {
          key: `${source.key}-${category.key}`,
          label: `${source.label} → ${category.label}`,
          indices: members,
          source,
          category,
          path: `M0 ${start} C240 ${start} 240 ${end} 480 ${end}
               v${height} C240 ${end + height} 240 ${start + height} 0 ${start + height}Z`,
        },
      ];
    })
  );
  return { left, right, bands, groups: [...left, ...right, ...bands] };
}
