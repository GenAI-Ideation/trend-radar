import {
  CATEGORY_META,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOURCE_META,
  getSiteUrl,
} from "@/lib/constants";
import { getPublishedTrendsForFeed } from "@/lib/queries";

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const items = await getPublishedTrendsForFeed(40);
  const lastBuildDate =
    items[0]?.publishedAt ? new Date(items[0].publishedAt).toUTCString() : new Date().toUTCString();

  const itemsXml = items
    .map((item) => {
      const link = `${siteUrl}/trends/${item.slug}`;
      const pubDate = item.publishedAt
        ? new Date(item.publishedAt).toUTCString()
        : new Date(item.createdAt).toUTCString();
      const categoryLabel = CATEGORY_META[item.category]?.label ?? item.category;
      const sourceLabel = SOURCE_META[item.primarySource]?.label ?? item.primarySource;
      const description = `${item.oneLiner}\n\n왜 주목해야 하나: ${item.whyItMatters}\n원문: ${item.primaryUrl}`;

      return [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(categoryLabel)}</category>`,
        `      <category>${escapeXml(sourceLabel)}</category>`,
        `      <description>${escapeXml(description)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} — AI · 기술 트렌드 브리핑</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>ko</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
