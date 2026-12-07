import { z } from "zod";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { isSameOrigin } from "@/lib/auth/origin";
import { finishHeroUpload, generateHeroPoster, prepareHeroUpload, rotateHeroVideo } from "@/lib/content/media";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("prepare"), type: z.enum(["image", "video"]) }),
  z.object({ action: z.literal("finish"), id: z.string().regex(/^[a-f\d]{24}$/i) }),
  z.object({ action: z.literal("rotate"), id: z.string().regex(/^[a-f\d]{24}$/i), rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]) }),
  z.object({ action: z.literal("poster"), id: z.string().regex(/^[a-f\d]{24}$/i), rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]), offset: z.number().min(0).max(120) }),
]);

export async function POST(request: Request) {
  const admin = await getActiveAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid upload request." }, { status: 400 });
  try {
    const result = input.data.action === "prepare" ? await prepareHeroUpload(input.data.type, admin.id) : input.data.action === "rotate" ? await rotateHeroVideo(input.data.id, input.data.rotation, admin.id) : input.data.action === "poster" ? await generateHeroPoster(input.data.id, input.data.rotation, input.data.offset, admin.id) : await finishHeroUpload(input.data.id, admin.id);
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error && ["Upload not found.", "Video processing is not complete. Try again shortly.", "Unsupported file or the video exceeds two minutes or 90 MB.", "Choose a frame within the video.", "Process the video rotation first."].includes(error.message)
      ? error.message : "Upload or processing could not be verified. Check the file and try again.";
    return Response.json({ error: message }, { status: 400 });
  }
}
