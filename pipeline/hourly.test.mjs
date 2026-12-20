import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { communityEntries, hourlyEdition, mergeCandidates, removePublished } from "./collect.mjs";
import { ingestPayloadSchema, labPayloadSchema } from "../src/lib/publish-schema.mjs";

const sample = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const legacy = sample("sample-briefing.json");
const idea = sample("sample-experiment.json");
const edition = hourlyEdition(new Date("2026-12-19T15:00:00Z"));
const hourly = {
  briefing: { ...legacy.briefing, ...edition },
  items: [{ ...legacy.items[0], slug: `${edition.slug}-story` }],
};
const reddit = {
  platform: "reddit",
  url: "https://example.org/tool?utm_source=reddit",
  discussionUrl: "https://www.reddit.com/r/LocalLLaMA/comments/abc1/topic/",
  title: "Local inference benchmark",
  publishedAt: "2026-12-20",
};

test("KST midnight rolls over, and the 24 hourly editions coexist with the legacy contract", () => {
  assert.equal(edition.slug, "2026-12-20-h00");
  assert.equal(hourlyEdition(new Date("2026-12-19T14:59:59Z")).slug, "2026-12-19-h23");
  ingestPayloadSchema.parse(legacy);
  for (let i = 0; i < 24; i++) {
    const part = hourlyEdition(new Date(Date.parse("2026-12-19T15:00:00Z") + i * 3600000));
    ingestPayloadSchema.parse({
      briefing: { ...legacy.briefing, ...part },
      items: [{ ...legacy.items[0], slug: part.slug + "-topic" }],
    });
  }
});

test("hour, edition slug, and unique story slugs must agree", () => {
  for (const invalid of [
    { ...hourly, briefing: { ...hourly.briefing, editionSlot: "h24" } },
    { ...hourly, briefing: { ...hourly.briefing, editionSlot: "h07" } },
    { ...hourly, briefing: { ...hourly.briefing, editionSlot: "morning" }, items: legacy.items },
    { ...legacy, items: hourly.items },
    { ...hourly, items: legacy.items },
    { ...hourly, items: [...hourly.items, ...hourly.items] },
  ]) assert.equal(ingestPayloadSchema.safeParse(invalid).success, false);
});

test("only direct posts in the five monitored communities qualify", () => {
  const valid = [
    ...["StableDiffusion", "MachineLearning", "LocalLLaMA"].map((name) => ({
      ...reddit, discussionUrl: reddit.discussionUrl.replace("LocalLLaMA", name),
    })),
    ...["aiart", "characterai"].map((name) => ({
      ...reddit, platform: "arcalive", discussionUrl: `https://arca.live/b/${name}/123`,
    })),
  ];
  assert.equal(communityEntries(valid).length, 5);
  const withSource = (source) => ({
    ...hourly,
    items: [{ ...hourly.items[0], primarySource: source.platform, sources: [source] }],
  });
  for (const source of valid) ingestPayloadSchema.parse(withSource(source));
  for (const discussionUrl of [
    "https://reddit.com/r/MachineLearning/", "https://reddit.com/r/other/comments/post/",
    "https://www.reddit.com.example.org/r/LocalLLaMA/comments/abc1/", "https://arca.live/b/aiart/123",
  ]) {
    const source = { ...reddit, discussionUrl };
    assert.throws(() => communityEntries([source]));
    assert.equal(ingestPayloadSchema.safeParse(withSource(source)).success, false);
  }
});

test("two subreddits count as one platform and previous primary or discussion links are suppressed", () => {
  const posts = communityEntries([reddit, {
    ...reddit, discussionUrl: "https://reddit.com/r/MachineLearning/comments/xyz2/",
  }]);
  const candidates = mergeCandidates([...posts, {
    platform: "hackernews", url: "https://example.org/tool/", discussionUrl: "https://news.ycombinator.com/item?id=9", title: "Tool",
  }]);
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].sources.length, 3);
  assert.equal(candidates[0].crossSourceCount, 2);
  for (const primaryUrl of ["https://example.org/tool#top", "https://reddit.com/r/localllama/comments/abc1/"]) {
    assert.deepEqual(removePublished(candidates, [{ primaryUrl, sources: [] }]), []);
  }
  assert.equal(removePublished(candidates, []).length, 1);
});

test("ideas cannot claim results and completed reports need a verdict, result and limitations", () => {
  labPayloadSchema.parse(idea);
  const check = (extra) => labPayloadSchema.safeParse({ ...idea, experiment: { ...idea.experiment, ...extra } }).success;
  assert.equal(check({ result: "untested" }), false);
  assert.equal(check({ status: "running" }), false);
  assert.equal(check({ status: "running", progress: "긴 문서 30개 중 10개 처리" }), true);
  assert.equal(check({ status: "blocked", progress: "동일한 GPU가 없어 재현을 보류합니다." }), true);
  const done = { status: "completed", verdict: "inconclusive", result: "표본이 부족해 두 조건 간 차이를 판별하지 못했습니다." };
  assert.equal(check(done), false);
  assert.equal(check({ ...done, limitations: "한 대에서 한 번씩만 실행했습니다." }), true);
  assert.equal(check({ ...done, limitations: "한 대에서 한 번씩만 실행했습니다.", codeUrl: "javascript:alert(1)" }), false);
});
