import { z } from "zod";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { isSameOrigin } from "@/lib/auth/origin";
import { deleteHeroVersion, discardHeroDraft, getHeroEditorData, publishHero, restoreHeroVersion, saveHeroDraft } from "@/lib/content/hero";
import { heroSchema } from "@/validators/hero.schema";

const commandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), hero: heroSchema }),
  z.object({ action: z.literal("discard") }),
  z.object({ action: z.literal("publish"), note: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("restore"), id: z.string().regex(/^[a-f\d]{24}$/i) }),
  z.object({ action: z.literal("delete-version"), id: z.string().regex(/^[a-f\d]{24}$/i) }),
]);

export async function GET() {
  if (!await getActiveAdmin()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await getHeroEditorData(), { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const admin = await getActiveAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const command = commandSchema.safeParse(await request.json().catch(() => null));
  if (!command.success) return Response.json({ error: "Please check the entered details." }, { status: 400 });
  try {
    switch (command.data.action) {
      case "save": await saveHeroDraft(command.data.hero, admin.id); break;
      case "discard": await discardHeroDraft(admin.id); break;
      case "publish": await publishHero(admin.id, command.data.note); break;
      case "restore": await restoreHeroVersion(command.data.id, admin.id); break;
      case "delete-version": await deleteHeroVersion(command.data.id); break;
    }
    return Response.json(await getHeroEditorData(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error && error.message === "This older version also contains other sections and cannot be deleted."
      ? error.message : "Could not complete this action. Check that the video is ready and try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
