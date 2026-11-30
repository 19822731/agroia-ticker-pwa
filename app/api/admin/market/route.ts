import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getStoredMarketSnapshot, saveMarketSnapshot } from "@/lib/db";
import { MarketDataPayload } from "@/data/market-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const data = await getStoredMarketSnapshot();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/admin/market error:", err);
    return NextResponse.json(
      { error: "Error leyendo la base de datos." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const payload = (await request.json()) as MarketDataPayload;
    if (
      !payload?.spotPrice?.value ||
      Number.isNaN(Number(payload.spotPrice.value)) ||
      Number(payload.spotPrice.value) <= 0
    ) {
      return NextResponse.json(
        { error: "El precio spot debe ser un número mayor a 0." },
        { status: 400 }
      );
    }

    const saved = await saveMarketSnapshot(payload, "admin");
    revalidatePath("/");
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    console.error("PUT /api/admin/market error:", err);
    return NextResponse.json(
      { error: "No se pudo guardar la cotización." },
      { status: 500 }
    );
  }
}
