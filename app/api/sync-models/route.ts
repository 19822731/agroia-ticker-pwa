import { NextRequest, NextResponse } from "next/server";

/**
 * app/api/sync-models/route.ts
 * Dispara on-demand el workflow de GitHub Actions que ejecuta
 * `scripts/agroia_sync_and_models.py` y publica el nuevo snapshot en `/api/market-data`.
 *
 * Variables de entorno requeridas en Vercel:
 *   - AGROIA_ADMIN_TOKEN   (mismo token usado en /admin y /api/market-data)
 *   - GITHUB_DISPATCH_PAT  (Personal Access Token con permiso actions:write)
 *   - GITHUB_REPO_OWNER    (ej: "19822731")
 *   - GITHUB_REPO_NAME     (ej: "agroia-ticker-pwa")
 *   - GITHUB_WORKFLOW_FILE (ej: "agroia_weekly_sync.yml")
 */

export async function POST(req: NextRequest) {
  const expectedToken = process.env.AGROIA_ADMIN_TOKEN;
  const authHeader = req.headers.get("authorization") || "";

  if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const pat = process.env.GITHUB_DISPATCH_PAT;
  const owner = process.env.GITHUB_REPO_OWNER || "19822731";
  const repo = process.env.GITHUB_REPO_NAME || "agroia-ticker-pwa";
  const workflowFile = process.env.GITHUB_WORKFLOW_FILE || "agroia_weekly_sync.yml";

  if (!pat) {
    return NextResponse.json(
      { error: "Falta configurar GITHUB_DISPATCH_PAT en las variables de entorno." },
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