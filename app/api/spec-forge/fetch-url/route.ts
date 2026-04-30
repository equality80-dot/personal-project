function stripHTML(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "")
    .replace(/&gt;/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const PRIVATE_HOSTNAME = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1|0\.0\.0\.0)/i;

function isValidURL(str: string): boolean {
  try {
    const url = new URL(str);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (PRIVATE_HOSTNAME.test(url.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { url } = body;
  if (!url || !isValidURL(url)) {
    return Response.json({ error: "Valid URL is required" }, { status: 400 });
  }

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SpecForge/1.0)" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return Response.json(
        { error: `Failed to fetch URL: HTTP ${response.status}` },
        { status: 422 }
      );
    }

    const html = await response.text();
    const text = stripHTML(html).slice(0, 50000);

    return Response.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: `Cannot access URL: ${message}` }, { status: 422 });
  }
}
