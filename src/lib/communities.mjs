// Use the same channel list to plan public searches and validate cited discussions.
export const communitySearches = [
  { platform: "reddit", path: "r/LocalLLaMA", terms: "benchmark OR inference OR quantization" },
  { platform: "reddit", path: "r/StableDiffusion", terms: "workflow OR VRAM OR benchmark OR release" },
  { platform: "reddit", path: "r/MachineLearning", terms: "research OR paper OR replication" },
  { platform: "arcalive", path: "b/aiart", terms: "정보 OR 워크플로우 OR 학습 OR 최적화" },
  { platform: "arcalive", path: "b/characterai", terms: "벤치마크 OR 추론 OR 모델 비교 OR 컨텍스트" },
].map(({ platform, path, terms }) => {
  const domain = platform === "reddit" ? "reddit.com" : "arca.live";
  return { platform, path, domain, query: `site:${domain}/${path}/ ${terms}` };
});

export function discussionChannel(platform, url) {
  if (platform !== "reddit" && platform !== "arcalive") return;
  if (!URL.canParse(url)) return;
  const { hostname, pathname, protocol, username, password, port } = new URL(url);
  if (protocol !== "https:" || username || password || port) return;
  const [, group, name, id, post] = pathname.split("/");
  return communitySearches.find((channel) =>
    channel.platform === platform &&
    channel.domain === hostname.replace(/^www\./, "") &&
    channel.path.toLowerCase() === `${group}/${name}`.toLowerCase() &&
    (platform === "reddit" ? id === "comments" && /^[a-z0-9]+$/i.test(post ?? "") : /^\d+$/.test(id ?? ""))
  );
}
