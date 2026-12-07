import { z } from "zod";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { isSameOrigin } from "@/lib/auth/origin";
import { deleteFeaturedVersion, discardFeaturedDraft, getFeaturedEditorData, getFeaturedHistory, publishFeatured, restoreFeatured, saveFeaturedDraft } from "@/lib/content/featuredStory";
import { featuredStorySchema } from "@/validators/featuredStory";

const schema = z.discriminatedUnion("action", [z.object({ action: z.literal("save"), story: featuredStorySchema }), z.object({ action: z.enum(["publish", "discard"]) }), z.object({ action: z.enum(["restore", "delete-version"]), id: z.string().regex(/^[a-f\d]{24}$/i) })]);
export async function GET(request: Request) {
  if (!await getActiveAdmin()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try { return Response.json(new URL(request.url).searchParams.get("history") === "1" ? await getFeaturedHistory() : await getFeaturedEditorData(), { headers: { "Cache-Control": "private, no-store" } }); }
  catch { return Response.json({ error: "Unable to load featured story." }, { status: 500 }); }
}
export async function POST(request: Request) {
  const admin = await getActiveAdmin(); if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null)); if (!input.success) return Response.json({ error: "Invalid content." }, { status: 400 });
  try {
    switch (input.data.action) {
      case "save": await saveFeaturedDraft(input.data.story, admin.id); break;
      case "publish": await publishFeatured(admin.id); break;
      case "discard": await discardFeaturedDraft(admin.id); break;
      case "restore": await restoreFeatured(input.data.id, admin.id); break;
      case "delete-version": await deleteFeaturedVersion(input.data.id); break;
    }
    return Response.json(await getFeaturedEditorData(), { headers: { "Cache-Control": "private, no-store" } });
  } catch { return Response.json({ error: "Unable to complete the featured story action." }, { status: 500 }); }
}
