#!/usr/bin/env python3
"""
AgroIA Ticker - Cliente CLI para publicar cotizaciones desde el motor PRD
========================================================================
Permite conectar el motor local de AgroIA (`Algoritmo v.2 /motor_prd_diario.py`)
con la PWA desplegada en Vercel, autenticándose contra `/api/admin/auth`
y publicando un nuevo snapshot en Neon Postgres vía `PUT /api/admin/market`.

Uso:
  export AGROIA_TICKER_URL="https://agroia-ticker-pwa.vercel.app"
  export AGROIA_ADMIN_PASSWORD="tu-clave-admin"
  python3 scripts/update_market_data.py --spot 24600 --forecast 24350 --min 24100 --max 24500 --direct 24350
"""

import argparse
import http.cookiejar
import json
import os
import sys
import urllib.request


def build_opener():
    cj = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))


def request_json(opener, method: str, url: str, payload=None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    with opener.open(req, timeout=15) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def main():
    parser = argparse.ArgumentParser(description="Publicar cotización en AgroIA Ticker PWA")
    parser.add_argument("--spot", type=int, required=True, help="Precio spot ARS por bolsa 50kg")
    parser.add_argument("--forecast", type=int, required=True, help="Proyección a 7 días ARS")
    parser.add_argument("--min", dest="range_min", type=int, required=True, help="Banda mínima ARS")
    parser.add_argument("--max", dest="range_max", type=int, required=True, help="Banda máxima ARS")
    parser.add_argument("--direct", type=int, required=True, help="Precio directo PRD ARS")
    parser.add_argument("--sentiment", choices=["alcista", "bajista", "lateral"], default="lateral")
    parser.add_argument("--summary", type=str, default=None, help="Resumen del pronóstico")
    args = parser.parse_args()

    base_url = os.environ.get("AGROIA_TICKER_URL", "https://agroia-ticker-pwa.vercel.app").rstrip("/")
    password = os.environ.get("AGROIA_ADMIN_PASSWORD")
    if not password:
        print("Error: definí la variable de entorno AGROIA_ADMIN_PASSWORD", file=sys.stderr)
        sys.exit(1)

    opener = build_opener()
    status, _ = request_json(opener, "POST", f"{base_url}/api/admin/auth", {"password": password})
    if status != 200:
        print("Error de autenticación en el panel admin.", file=sys.stderr)
        sys.exit(1)

    _, current = request_json(opener, "GET", f"{base_url}/api/admin/market")
    prev_spot = current["spotPrice"]["value"]
    diff = args.spot - prev_spot
    pct = round((diff / prev_spot) * 100, 2) if prev_spot else 0.0
    exp_pct = round(((args.forecast - args.spot) / args.spot) * 100, 2)
    savings_bag = max(0, args.spot - args.direct)

    current["spotPrice"]["value"] = args.spot
    current["spotPrice"]["changeAmount"] = diff
    current["spotPrice"]["changePercent"] = pct
    current["agroiaForecast"]["nextWeekPrice"] = args.forecast
    current["agroiaForecast"]["expectedChangePercent"] = exp_pct
    current["agroiaForecast"]["priceRange"] = {"min": args.range_min, "max": args.range_max}
    current["agroiaForecast"]["sentiment"] = args.sentiment
    if args.summary:
        current["agroiaForecast"]["sentimentSummary"] = args.summary
    current["directTradingBenefit"]["suggestedDirectPrice"] = args.direct
    current["directTradingBenefit"]["estimatedSavingsPerBag"] = savings_bag
    current["directTradingBenefit"]["estimatedSavingsPerTruckload"] = savings_bag * 600

    _, updated = request_json(opener, "PUT", f"{base_url}/api/admin/market", current)
    print(f"✅ Publicado correctamente en {base_url}")
    print(f"   Spot: ${updated['data']['spotPrice']['value']:,} ({pct:+.2f}%)")
    print(f"   Proyección 7d: ${updated['data']['agroiaForecast']['nextWeekPrice']:,}")


if __name__ == "__main__":
    main()
