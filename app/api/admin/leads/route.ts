import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { listLeads } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const result = await listLeads(500);
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/admin/leads error:", err);
    return NextResponse.json(
      { error: "No se pudieron obtener los leads." },
      { status: 500 }
    );
  }
}
