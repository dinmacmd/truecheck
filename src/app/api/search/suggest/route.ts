import type { NextRequest } from "next/server";
import { getRepo } from "@/lib/data/repo";
import { createRateLimiter, handleSuggest, isSearchDisabled } from "@/lib/search/suggest";

/**
 * GET /api/search/suggest?q=… → up to 8 registered products for the search box.
 * Always JSON with a status of ok, error or disabled (see lib/search/suggest.ts).
 */

// About two keystrokes a second per visitor, with room for bursts. Each server instance counts separately.
const limiter = createRateLimiter({ limit: 40, windowMs: 20_000 });

function callerKey(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export async function GET(request: NextRequest) {
  const { httpStatus, body } = await handleSuggest(request.nextUrl.searchParams.get("q"), callerKey(request), {
    disabled: isSearchDisabled(process.env),
    limiter,
    search: (input) => getRepo().suggestProducts(input),
    logError: (message, err) => console.error(message, err),
  });
  return Response.json(body, { status: httpStatus, headers: { "Cache-Control": "no-store" } });
}
