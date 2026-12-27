import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/constants";
import { monetizeConfig } from "@/lib/monetize";
import { getArchiveData, getPublishedTrendsForFeed } from "@/lib/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const effectiveDate = new Date(
    `${monetizeConfig.compliance.privacyEffectiveDate}T00:00:00Z`
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/lab`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/archive`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: effectiveDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: effectiveDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/support`,
      lastModified: effectiveDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}${monetizeConfig.compliance.accountDeletePath}`,
      lastModified: effectiveDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const [archiveData, trendItems] = await Promise.all([
    getArchiveData(),
    getPublishedTrendsForFeed(200),
  ]);

  const briefingRoutes: MetadataRoute.Sitemap = archiveData.briefings.map(
    (briefing) => ({
      url: `${siteUrl}/briefings/${briefing.slug}`,
      lastModified: briefing.updatedAt ? new Date(briefing.updatedAt) : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    })
  );

  const trendRoutes: MetadataRoute.Sitemap = trendItems.map((item) => ({
    url: `${siteUrl}/trends/${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...briefingRoutes, ...trendRoutes];
}
