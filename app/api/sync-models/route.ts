import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * app/api/sync-models/route.ts
 * Dispara on-demand el workflow de GitHub Actions que ejecuta
 * `scripts/agroia_sync_and_models.py` y publica el nuevo snapshot en `/api/market-data`.
 *
 * Acepta autenticación por:
 *   1. Cookie de sesión del panel `/admin` (isAdminAuthenticated)
 *   2. Header `Authorization: Bearer <AGROIA_ADMIN_TOKEN>`
 */

function hasValidBearerToken(req: NextRequest): boolean {
  const expectedToken = process.env.AGROIA_ADMIN_TOKEN;
  if (!expectedToken) return false;
  const authHeader = req.headers.get("authorization") || "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;
  const candidate = authHeader.slice(prefix.length);
  const a = Buffer.from(candidate);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const authed = (await isAdminAuthenticated()) || hasValidBearerToken(req);
  if (!authed) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const pat = process.env.GITHUB_DISPATCH_PAT;
  const owner = process.env.GITHUB_REPO_OWNER || "19822731";
  const repo = process.env.GITHUB_REPO_NAME || "agroia-ticker-pwa";
  const workflowFile = process.env.GITHUB_WORKFLOW_FILE || "agroia_weekly_sync.yml";

  if (!pat) {
    return NextResponse.json(
      { error: "Falta configurar GITHUB_DISPATCH_PAT en las variables de entorno de Vercel." },
      { status: 500 }
    );
  }

  const dispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/dispatches`;
  const ghRes = await fetch(dispatchUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({ ref: "main" }),
  });

  if (!ghRes.ok) {
    const errText = await ghRes.text();
    return NextResponse.json(
      { error: `GitHub Actions devolvió HTTP ${ghRes.status}: ${errText}` },
      { status: 502 }
    );
  }

  return NextResponse.json({
    status: "dispatched",
    message:
      "Sincronización iniciada en GitHub Actions. En ~45 segundos se publicará el nuevo snapshot en /api/market-data.",
    triggered_at: new Date().toISOString(),
  });
}
