import { getActiveAdmin } from "@/lib/auth/authorization";
import { getHeroVersions } from "@/lib/content/hero";

export async function GET() {
  if (!await getActiveAdmin()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await getHeroVersions(), { headers: { "Cache-Control": "private, no-store" } });
}
