import { getApiContext } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { agentCatalog } from "@/lib/agents";

export async function GET() {
  const context = await getApiContext();
  if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

  return jsonOk({
    agents: agentCatalog.map(({ apiKeyEnv, ...agent }) => agent)
  });
}
