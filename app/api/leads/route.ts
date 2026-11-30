import { NextRequest, NextResponse } from "next/server";
import { upsertLead } from "@/lib/db";

const ALLOWED_ROLES = new Set([
  "productor",
  "ingenio",
  "distribuidor",
  "industria",
  "otro",
]);

function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawPhone = typeof body?.phone === "string" ? body.phone : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const roleRaw = typeof body?.role === "string" ? body.role.trim().toLowerCase() : "productor";
    const source = typeof body?.source === "string" ? body.source.trim() : "pwa_alerts";

    const normalized = normalizePhone(rawPhone);
    const digitCount = normalized.replace(/\D/g, "").length;
    if (digitCount < 8 || digitCount > 16) {
      return NextResponse.json(
        { error: "Ingresá un número de WhatsApp válido (con código de área)." },
        { status: 400 }
      );
    }

    const role = ALLOWED_ROLES.has(roleRaw) ? roleRaw : "productor";

    const lead = await upsertLead({
      name,
      phone: normalized,
      role,
      source,
    });

    return NextResponse.json({
      ok: true,
      id: lead.id,
      phone: lead.phone,
    });
  } catch (err) {
    console.error("POST /api/leads error:", err);
    return NextResponse.json(
      { error: "No pudimos registrar tu suscripción. Intentá nuevamente." },
      { status: 500 }
    );
  }
}
