import { z } from "zod";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { isSameOrigin } from "@/lib/auth/origin";
import { deleteWorkVersion, discardWork, getWorkEditorData, getWorkHistory, publishWork, restoreWork, saveWorkDraft } from "@/lib/content/selectedWork";
import { selectedProjectsSchema } from "@/validators/siteContent";

const inputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), projects: selectedProjectsSchema }),
  z.object({ action: z.enum(["publish", "discard"]) }),
  z.object({ action: z.enum(["restore", "delete-version"]), id: z.string().regex(/^[a-f\d]{24}$/i) }),
]);

export async function GET(request: Request) {
  if (!await getActiveAdmin()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const data = new URL(request.url).searchParams.get("history") === "1" ? await getWorkHistory() : await getWorkEditorData();
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return Response.json({ error: "Unable to load selected work." }, { status: 500 }); }
}

export async function POST(request: Request) {
  const admin = await getActiveAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid content." }, { status: 400 });
  try {
    switch (input.data.action) {
      case "save": await saveWorkDraft(input.data.projects, admin.id); break;
      case "publish": await publishWork(admin.id); break;
      case "discard": await discardWork(admin.id); break;
      case "restore": await restoreWork(input.data.id, admin.id); break;
      case "delete-version": await deleteWorkVersion(input.data.id); break;
    }
    return Response.json(await getWorkEditorData(), { headers: { "Cache-Control": "private, no-store" } });
  } catch { return Response.json({ error: "Unable to complete the selected work action." }, { status: 500 }); }
}
