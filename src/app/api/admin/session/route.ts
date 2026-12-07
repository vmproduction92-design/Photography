import { getActiveAdmin } from "@/lib/auth/authorization";

export async function GET() {
  const admin = await getActiveAdmin();
  if (!admin) return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
  return Response.json({ success: true, data: admin }, { headers: { "Cache-Control": "no-store" } });
}
