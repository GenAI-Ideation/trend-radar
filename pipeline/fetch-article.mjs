#!/usr/bin/env node
/**
 * Trend Radar Article & Discussion Reader (Zero external npm dependencies, Node 22+)
 *
 * Fetches a primary article URL or GeekNews/HN discussion page with a safe timeout,
 * strips scripts/styles/navigation boilerplate, and prints clean readable text
 * so the local agent can read sources "like a human browsing".
 *
 * Usage:
 *   node pipeline/fetch-article.mjs --url https://example.com/post
 *   node pipeline/fetch-article.mjs https://news.hada.io/topic?id=12345 --json --max-chars 8000
 */

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) TrendRadarReader/1.0";

function parseArgs(argv) {
  const opts = {
    url: null,
    maxChars: 12_000,
    timeoutMs: 12_000,
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (arg === "--max-chars" && argv[i + 1]) {
      opts.maxChars = Math.max(500, Math.min(60_000, Number(argv[++i]) || 12_000));
    } else if (arg === "--timeout" && argv[i + 1]) {
      opts.timeoutMs = Math.max(1000, Math.min(30_000, Number(argv[++i]) || 12_000));
    } else if (arg === "--json") {
      opts.json = true;
    } else if (!arg.startsWith("-") && !opts.url) {
      opts.url = arg;
    }
  }

  return opts;
}

function decodeHtmlEntities(str) {
  return str
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    );
}

function extractReadableText(html) {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : "";

  const articleMatch =
    /<article[\s\S]*?<\/article>/i.exec(html) ||
    /<main[\s\S]*?<\/main>/i.exec(html);
  const bodySource = articleMatch ? articleMatch[0] : html;

  const cleaned = bodySource
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<(h[1-6]|p|li|blockquote|pre|tr|div|br)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const text = decodeHtmlEntities(cleaned)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n\n");

  return { title, text };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.url || !/^https?:\/\//i.test(opts.url)) {
    console.error("Usage: node pipeline/fetch-article.mjs --url <http(s)://...>");
    process.exit(1);
  }

  const res = await fetch(opts.url, {
    redirect: "follow",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html, text/plain, application/json;q=0.9",
      "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
    },
    signal: AbortSignal.timeout(opts.timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} fetching ${opts.url}`);
  }

  const contentType = res.headers.get("content-type") || "";
  const raw = await res.text();

  let title = "";
  let text = "";

  if (contentType.includes("text/html") || raw.trimStart().startsWith("<")) {
    const extracted = extractReadableText(raw);
    title = extracted.title;
    text = extracted.text;
  } else {
    text = raw.trim();
  }

  const truncated = text.length > opts.maxChars;
  const finalText = truncated ? `${text.slice(0, opts.maxChars)}\n\n[...truncated]` : text;

  if (opts.json) {
    process.stdout.write(
      `${JSON.stringify(
        {
          url: opts.url,
          finalUrl: res.url,
          contentType,
          title,
          charCount: text.length,
          truncated,
          fetchedAt: new Date().toISOString(),
          text: finalText,
        },
        null,
        2
      )}\n`
    );
  } else {
    if (title) {
      process.stdout.write(`# ${title}\nSource: ${res.url}\n\n`);
    } else {
      process.stdout.write(`Source: ${res.url}\n\n`);
    }
    process.stdout.write(`${finalText}\n`);
  }
}

main().catch((err) => {
  console.error(`[fetch-article] Error: ${err.message}`);
  process.exit(1);
});
