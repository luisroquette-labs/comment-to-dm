import { isCronRequest } from "@/lib/auth";
import { runMaintenance } from "@/lib/maintenance";

export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("unauthorized", { status: 401 });
  return Response.json(await runMaintenance(new URL(req.url).origin));
}
