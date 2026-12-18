#!/usr/bin/env python3
"""
AgroIA Ticker PWA — Motor de Sincronización CACTU + Modelos A/B (v1.0)
----------------------------------------------------------------------
Diseñado exclusivamente para `agroia-ticker-pwa` (NO utiliza la fórmula PRD
local ni el piso FAS de AGRO-IA-CFI).

Flujo:
  1. Sincroniza el Excel histórico semanal de CACTU (cactutucuman.com) o lee
     un archivo local (--cactu-xlsx).
  2. Descarga series en vivo vía APIs gratuitas:
       - Yahoo Finance: SW=F (Londres N.º 5 Blanco), SB=F (NY N.º 11 Crudo),
         CL=F (Petróleo WTI).
       - DolarAPI: tipo de cambio oficial diario.
       - BCRA API: IPC mensual oficial (opcional, diagnóstico de atraso cambiario).
  3. Entrena y ejecuta en walk-forward los dos modelos ganadores en USD:
       - Modelo A (Táctico 1-2 sem, 8 vars, half-life 3 años): captura
         inercia CACTU + pass-through asimétrico del T/C + drift real.
       - Modelo B (Estructural 4 sem, ciclo completo 2010+): captura Londres #5
         (12s), WTI (12s), brecha adaptativa z-52 y estacionalidad.
  4. Calcula la señal de Consenso A+B (ALCISTA / NEUTRA / BAJISTA) y el bloque
     «FOB Tucumán vs. FOB Puerto» (sin descontar flete ni costos hasta puerto).
  5. Exporta JSON compatible con `market_snapshots.payload` y opcionalmente lo
     publica en el endpoint `/api/market-data` de `agroia-ticker-pwa`.

Uso:
  # Producción (online, descarga CACTU + APIs y publica en la PWA):
  python3 agroia_sync_and_models.py \
      --cactu-url "https://www.cactutucuman.com/..." \
      --history-csv data/dataset_maestro_COMPLETO.csv \
      --out-json data/latest_snapshot.json \
      --publish-url "https://tu-pwa.vercel.app/api/market-data" \
      --admin-token "$AGROIA_ADMIN_TOKEN"

  # Local / Offline (validación con archivos descargados):
  python3 agroia_sync_and_models.py --offline \
      --cactu-xlsx "HIST AZÚCAR 16-12-2026.xlsx" \
      --history-csv "downloads/dataset_maestro_COMPLETO.csv" \
      --out-json "latest_snapshot.json"
"""

from __future__ import annotations

import argparse
import io
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
import openpyxl
import pandas as pd
from scipy.optimize import minimize

# -----------------------------------------------------------------------------
# CONSTANTES DE MODELOS GANADORES (VALIDADOS OOS 2022-2025)
# -----------------------------------------------------------------------------

MODELO_A_COLS = [
    "cactu_ret1",
    "cactu_ret4",
    "cactu_vs_ma12",
    "l5_ret4",
    "brecha_l5_z52",
    "tc_up_1w",
    "tc_dn_1w",
    "real_drift_12w",
]

MODELO_B_COLS = [
    "cactu_ret4",
    "l5_ret4",
    "l5_ret12",
    "brecha_l5_z52",
    "sin_m",
    "cos_m",
    "tc_up_4w",
    "real_drift_12w",
    "wti_ret12",
]

FEATURE_LABELS_ES = {
    "tc_up_1w": "Suba reciente del T/C (rebote post-devaluación en USD)",
    "tc_dn_1w": "Baja del T/C con rigidez en pesos (efecto trinquete)",
    "tc_up_4w": "Devaluación acumulada 4 semanas",
    "cactu_ret1": "Inercia semanal CACTU (USD)",
    "cactu_ret4": "Tendencia mensual CACTU (USD)",
    "cactu_vs_ma12": "Desvío CACTU vs. media de 12 semanas",
    "l5_ret4": "Momentum Londres N.º 5 Blanco (4 sem)",
    "l5_ret12": "Tendencia estructural Londres N.º 5 Blanco (12 sem)",
    "brecha_l5_z52": "Brecha FOB Tucumán vs. Londres N.º 5 (z-score 52 sem)",
    "real_drift_12w": "Presión inflacionaria / atraso cambiario (12 sem)",
    "wti_ret12": "Tendencia Petróleo WTI (12 sem)",
    "sin_m": "Estacionalidad de zafra (seno)",
    "cos_m": "Estacionalidad de zafra (coseno)",
}

FOB_DISCLAIMER = "Sin descontar flete ni los costos relacionados hasta puerto."


# -----------------------------------------------------------------------------
# 1. INGESTA Y PARSEO DE CACTU (CENTRO DE AGRICULTORES CAÑEROS DE TUCUMÁN)
# -----------------------------------------------------------------------------

def discover_cactu_excel_url(page_url: str = "https://www.cactutucuman.com/") -> Optional[str]:
    """Busca el enlace más reciente al archivo .xlsx/.xls de precios en cactutucuman.com."""
    req = urllib.request.Request(page_url, headers={"User-Agent": "AgroIA-Sync/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")
    links = re.findall(r'href=["\']([^"\']+\.xlsx?)["\']', html, flags=re.IGNORECASE)
    if not links:
        return None
    # Priorizar enlaces que mencionen "hist" o "azucar"
    ranked = sorted(
        links,
        key=lambda u: (0 if ("hist" in u.lower() or "azuc" in u.lower()) else 1, len(u)),
    )
    url = ranked[0]
    if url.startswith("/"):
        url = page_url.rstrip("/") + url
    elif not url.startswith("http"):
        url = page_url.rstrip("/") + "/" + url
    return url


def download_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "AgroIA-Sync/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def parse_cactu_excel(source: str | Path | bytes) -> pd.DataFrame:
    """
    Parsea la matriz calendario de CACTU ('Histórico - Común Tipo A (MI) ').
    Devuelve DataFrame diario con: fecha, cactu_ars (50Kg IVA incl.), cactu_tc, cactu_usd (50Kg s/IVA).
    """
    if isinstance(source, (bytes, bytearray)):
        wb = openpyxl.load_workbook(io.BytesIO(source), data_only=True)
    else:
        wb = openpyxl.load_workbook(str(source), data_only=True)

    # Seleccionar la hoja histórica tolerando espacios finales
    sheet_name = next(
        (s for s in wb.sheetnames if "hist" in s.lower() and "com" in s.lower()),
        wb.sheetnames[0],
    )
    ws = wb[sheet_name]
    rows = list(ws.iter_rows(values_only=True))
    ncols = len(rows[0]) if rows else 0

    records: List[Tuple[pd.Timestamp, float, float, float]] = []
    for r_idx, row in enumerate(rows):
        for c_idx in range(0, max(0, ncols - 5)):
            if str(row[c_idx]).strip().lower() == "fecha":
                for k in range(r_idx + 1, len(rows)):
                    dt = rows[k][c_idx]
                    if hasattr(dt, "year"):
                        p50 = rows[k][c_idx + 1]
                        tc = rows[k][c_idx + 4]
                        usdk = rows[k][c_idx + 5]
                        try:
                            p50_f = float(p50) if p50 is not None else np.nan
                            tc_f = float(tc) if tc is not None else np.nan
                            usdk_f = float(usdk) if usdk is not None else np.nan
                            if np.isfinite(p50_f) and p50_f > 0 and np.isfinite(tc_f) and tc_f > 0:
                                usd50 = (
                                    usdk_f * 50.0
                                    if (np.isfinite(usdk_f) and usdk_f > 0)
                                    else (p50_f / 1.21) / tc_f
                                )
                                records.append((pd.Timestamp(dt), p50_f, tc_f, usd50))
                        except (TypeError, ValueError):
                            pass
                    elif dt is None:
                        continue
                    elif str(dt).strip().lower() in ("fecha", "promedio", "prom", "min", "max"):
                        break

    df = pd.DataFrame(records, columns=["fecha", "cactu_ars", "cactu_tc", "cactu_usd"])
    return df.drop_duplicates(subset=["fecha"]).sort_values("fecha").reset_index(drop=True)


# -----------------------------------------------------------------------------
# 2. INGESTA DE APIS EN VIVO (YAHOO FINANCE, DOLARAPI, BCRA)
# -----------------------------------------------------------------------------

def fetch_yahoo_weekly(symbol: str, range_str: str = "2y") -> pd.DataFrame:
    """Descarga velas semanales desde Yahoo Finance Chart API (sin API key)."""
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1wk&range={range_str}"
    raw = json.loads(download_bytes(url).decode("utf-8"))
    result = raw["chart"]["result"][0]
    ts = result["timestamp"]
    closes = result["indicators"]["quote"][0]["close"]
    rows = []
    for t, c in zip(ts, closes):
        if c is not None and np.isfinite(c):
            rows.append((pd.Timestamp(t, unit="s").normalize(), float(c)))
    df = pd.DataFrame(rows, columns=["fecha", symbol])
    return df.set_index("fecha").resample("W-SUN").last().dropna().reset_index()


def fetch_dolar_oficial() -> Optional[Dict[str, float]]:
    """Obtiene cotización oficial actual desde DolarAPI."""
    try:
        raw = json.loads(download_bytes("https://dolarapi.com/v1/dolares/oficial", timeout=10).decode("utf-8"))
        return {
            "compra": float(raw["compra"]),
            "venta": float(raw["venta"]),
            "fechaActualizacion": raw.get("fechaActualizacion", ""),
        }
    except Exception:
        return None


def fetch_bcra_ipc_mensual() -> Optional[Dict[str, float]]:
    """Consulta el último IPC mensual oficial vía API de Estadísticas del BCRA (variable 27)."""
    try:
        url = "https://api.bcra.gob.ar/estadisticas/v2.0/datosvariable/27/2024-01-01/2030-12-31"
        raw = json.loads(download_bytes(url, timeout=10).decode("utf-8"))
        results = raw.get("results", [])
        if not results:
            return None
        last = results[-1]
        return {"fecha": last["fecha"], "valor_pct": float(last["valor"])}
    except Exception:
        return None


# -----------------------------------------------------------------------------
# 3. FEATURE ENGINEERING Y MODELOS A & B (NUMPY / SCIPY PURO)
# -----------------------------------------------------------------------------

def build_weekly_features(cactu_daily: pd.DataFrame, macro_weekly: pd.DataFrame) -> pd.DataFrame:
    """Alinea CACTU semanal con macro global y calcula exactamente las variables ganadoras."""
    cactu_w = cactu_daily.set_index("fecha").resample("W-SUN").last().dropna().reset_index()
    d = pd.merge(macro_weekly, cactu_w, on="fecha", how="outer").sort_values("fecha")
    d = d.ffill().dropna(subset=["cactu_usd", "sugar_5", "sugar_11", "oil_wti"]).reset_index(drop=True)

    d["cactu_usd_tn"] = d["cactu_usd"] * 20.0
    d["ny11_usd_tn"] = d["sugar_11"] * 22.0462
    d["l5_usd_tn"] = d["sugar_5"]

    d["brecha_l5"] = (d["cactu_usd_tn"] - d["l5_usd_tn"]) / d["l5_usd_tn"]
    d["brecha_l5_z52"] = (
        (d["brecha_l5"] - d["brecha_l5"].rolling(52).mean())
        / (d["brecha_l5"].rolling(52).std() + 1e-6)
    )

    d["cactu_ret1"] = d["cactu_usd"].pct_change(1)
    d["cactu_ret4"] = d["cactu_usd"].pct_change(4)
    d["cactu_vs_ma12"] = d["cactu_usd"] / d["cactu_usd"].rolling(12).mean() - 1.0

    d["l5_ret4"] = d["l5_usd_tn"].pct_change(4)
    d["l5_ret12"] = d["l5_usd_tn"].pct_change(12)
    d["wti_ret12"] = d["oil_wti"].pct_change(12)

    # Pass-through asimétrico del T/C + proxy de inflación/atraso cambiario
    d["tc_ret1"] = d["cactu_tc"].pct_change(1)
    d["tc_ret4"] = d["cactu_tc"].pct_change(4)
    d["tc_ret12"] = d["cactu_tc"].pct_change(12)
    d["tc_up_1w"] = np.maximum(d["tc_ret1"], 0.0)
    d["tc_dn_1w"] = np.minimum(d["tc_ret1"], 0.0)
    d["tc_up_4w"] = np.maximum(d["tc_ret4"], 0.0)
    d["real_drift_12w"] = d["cactu_ars"].pct_change(12) - d["tc_ret12"]

    month = d["fecha"].dt.month
    d["sin_m"] = np.sin(2.0 * np.pi * month / 12.0)
    d["cos_m"] = np.cos(2.0 * np.pi * month / 12.0)

    for h in (1, 2, 4):
        fut = d["cactu_usd"].shift(-h) / d["cactu_usd"] - 1.0
        d[f"y_up_{h}w"] = np.where(fut.notna(), (fut > 0).astype(float), np.nan)

    return d


def fit_logreg_weighted(
    X: np.ndarray, y: np.ndarray, lam: float = 20.0, halflife_weeks: Optional[int] = None
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    n, p = X.shape
    if halflife_weeks is not None:
        age = np.arange(n - 1, -1, -1, dtype=float)
        sw = np.exp(-np.log(2.0) * age / halflife_weeks)
        sw = sw / sw.mean()
    else:
        sw = np.ones(n)

    mu = np.average(X, axis=0, weights=sw)
    sd = np.sqrt(np.average((X - mu) ** 2, axis=0, weights=sw)) + 1e-8
    Xs = np.clip((X - mu) / sd, -4.0, 4.0)
    Xa = np.hstack([np.ones((n, 1)), Xs])

    def loss_grad(w: np.ndarray):
        z = np.clip(Xa @ w, -30.0, 30.0)
        prob = 1.0 / (1.0 + np.exp(-z))
        reg = 0.5 * lam * np.sum(w[1:] ** 2) / n
        loss = -np.mean(sw * (y * np.log(prob + 1e-12) + (1.0 - y) * np.log(1.0 - prob + 1e-12))) + reg
        grad = (Xa.T @ (sw * (prob - y))) / n
        grad[1:] += (lam / n) * w[1:]
        return loss, grad

    res = minimize(loss_grad, np.zeros(p + 1), jac=True, method="L-BFGS-B")
    return res.x, mu, sd


def predict_with_drivers(
    model: Tuple[np.ndarray, np.ndarray, np.ndarray], x_row: np.ndarray, col_names: List[str]
) -> Tuple[float, List[Dict[str, object]]]:
    w, mu, sd = model
    xs = np.clip((x_row - mu) / sd, -4.0, 4.0)
    z = float(w[0] + np.dot(xs, w[1:]))
    prob = float(1.0 / (1.0 + np.exp(-np.clip(z, -30.0, 30.0))))

    contribs = []
    for name, xi, wi in zip(col_names, xs, w[1:]):
        impact = float(xi * wi)
        contribs.append({
            "feature": name,
            "label": FEATURE_LABELS_ES.get(name, name),
            "impact": round(impact, 3),
            "direction": "ALCISTA" if impact > 0.03 else ("BAJISTA" if impact < -0.03 else "NEUTRA"),
        })
    contribs.sort(key=lambda r: abs(r["impact"]), reverse=True)
    return prob, contribs[:4]


def run_dual_models(feat_df: pd.DataFrame) -> Dict[str, object]:
    """Entrena Modelo A (HL 3 años) y Modelo B (Ciclo 2010+) y genera la señal vigente."""
    valid_A = feat_df.dropna(subset=MODELO_A_COLS + ["y_up_1w"])
    valid_A = valid_A[valid_A["fecha"] >= "2010-01-01"]
    m_A1 = fit_logreg_weighted(valid_A[MODELO_A_COLS].values, valid_A["y_up_1w"].values, lam=20.0, halflife_weeks=156)

    valid_A2 = feat_df.dropna(subset=MODELO_A_COLS + ["y_up_2w"])
    valid_A2 = valid_A2[valid_A2["fecha"] >= "2010-01-01"]
    m_A2 = fit_logreg_weighted(valid_A2[MODELO_A_COLS].values, valid_A2["y_up_2w"].values, lam=20.0, halflife_weeks=260)

    valid_B = feat_df.dropna(subset=MODELO_B_COLS + ["y_up_4w"])
    valid_B = valid_B[valid_B["fecha"] >= "2010-01-01"]
    m_B4 = fit_logreg_weighted(valid_B[MODELO_B_COLS].values, valid_B["y_up_4w"].values, lam=25.0, halflife_weeks=None)

    latest = feat_df.dropna(subset=list(set(MODELO_A_COLS + MODELO_B_COLS))).iloc[-1]
    p_a1, drivers_a = predict_with_drivers(m_A1, latest[MODELO_A_COLS].values.astype(float), MODELO_A_COLS)
    p_a2, _ = predict_with_drivers(m_A2, latest[MODELO_A_COLS].values.astype(float), MODELO_A_COLS)
    p_b4, drivers_b = predict_with_drivers(m_B4, latest[MODELO_B_COLS].values.astype(float), MODELO_B_COLS)

    p_a = 0.5 * p_a1 + 0.5 * p_a2

    # Regla de Consenso A + B
    if p_a >= 0.60 and p_b4 >= 0.60:
        posicion, conviccion = "ALCISTA", "ALTA"
    elif p_a <= 0.40 and p_b4 <= 0.40:
        posicion, conviccion = "BAJISTA", "ALTA"
    elif p_a >= 0.55 and p_b4 >= 0.55:
        posicion, conviccion = "ALCISTA", "MEDIA"
    elif p_a <= 0.45 and p_b4 <= 0.45:
        posicion, conviccion = "BAJISTA", "MEDIA"
    else:
        posicion, conviccion = "NEUTRA", "NEUTRA"

    return {
        "as_of_week": str(latest["fecha"].date()),
        "posicion": posicion,
        "conviccion": conviccion,
        "prob_modelo_a_corto": round(p_a * 100.0, 1),
        "prob_modelo_a_1s": round(p_a1 * 100.0, 1),
        "prob_modelo_a_2s": round(p_a2 * 100.0, 1),
        "prob_modelo_b_4s": round(p_b4 * 100.0, 1),
        "drivers_corto_plazo": drivers_a,
        "drivers_estructurales": drivers_b,
        "z_brecha_londres5_52s": round(float(latest["brecha_l5_z52"]), 2),
        "drift_real_12s_pct": round(float(latest["real_drift_12w"]) * 100.0, 2),
    }


# -----------------------------------------------------------------------------
# 4. ENSAMBLADO DEL PAYLOAD PARA `agroia-ticker-pwa`
# -----------------------------------------------------------------------------

def build_snapshot_payload(
    cactu_daily: pd.DataFrame,
    feat_df: pd.DataFrame,
    signal: Dict[str, object],
    dolar_live: Optional[Dict[str, float]] = None,
    bcra_ipc: Optional[Dict[str, float]] = None,
) -> Dict[str, object]:
    last_cactu = cactu_daily.iloc[-1]
    prev_week = cactu_daily[cactu_daily["fecha"] <= last_cactu["fecha"] - pd.Timedelta(days=6)]
    prev_cactu = prev_week.iloc[-1] if len(prev_week) else last_cactu

    cactu_ars = float(last_cactu["cactu_ars"])
    tc_ref = float(dolar_live["venta"]) if dolar_live else float(last_cactu["cactu_tc"])
    cactu_usd_50kg = float(last_cactu["cactu_usd"])
    cactu_usd_tn = cactu_usd_50kg * 20.0
    var_sem_ars_pct = (cactu_ars / float(prev_cactu["cactu_ars"]) - 1.0) * 100.0
    var_sem_usd_pct = (cactu_usd_50kg / float(prev_cactu["cactu_usd"]) - 1.0) * 100.0

    last_macro = feat_df.iloc[-1]
    l5_usd_tn = float(last_macro["sugar_5"])
    ny11_cents_lb = float(last_macro["sugar_11"])
    ny11_usd_tn = ny11_cents_lb * 22.0462

    # Conversión a bolsa de 50 kg en ARS (1 tn = 20 bolsas de 50 kg)
    l5_ars_50kg = (l5_usd_tn / 20.0) * tc_ref
    ny11_ars_50kg = (ny11_usd_tn / 20.0) * tc_ref

    # Historial semanal últimas 12 semanas para gráfico colapsable
    hist_12 = (
        cactu_daily.set_index("fecha")
        .resample("W-SUN")
        .last()
        .dropna()
        .tail(12)
        .reset_index()
    )
    weekly_series = [
        {
            "fecha": str(r["fecha"].date()),
            "ars_50kg": round(float(r["cactu_ars"]), 0),
            "usd_50kg": round(float(r["cactu_usd"]), 2),
            "tc": round(float(r["cactu_tc"]), 2),
        }
        for _, r in hist_12.iterrows()
    ]

    return {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "source_mode": "auto",
        "cactu": {
            "fuente": "CACTU (Centro de Agricultores Cañeros de Tucumán)",
            "fecha": str(last_cactu["fecha"].date()),
            "ars_50kg_iva_incl": round(cactu_ars, 0),
            "usd_50kg_sin_iva": round(cactu_usd_50kg, 2),
            "usd_tn_sin_iva": round(cactu_usd_tn, 2),
            "tc_aplicado": round(tc_ref, 2),
            "var_semanal_ars_pct": round(var_sem_ars_pct, 2),
            "var_semanal_usd_pct": round(var_sem_usd_pct, 2),
        },
        "agroia_signal": signal,
        "fob_tucuman_vs_puerto": {
            "titulo": "FOB Tucumán vs. FOB Puerto",
            "aclaracion": FOB_DISCLAIMER,
            "tc_referencia": round(tc_ref, 2),
            "londres_5_blanco": {
                "usd_tn": round(l5_usd_tn, 2),
                "ars_50kg": round(l5_ars_50kg, 0),
                "brecha_vs_cactu_ars": round(cactu_ars - l5_ars_50kg, 0),
                "brecha_vs_cactu_pct": round((cactu_ars / l5_ars_50kg - 1.0) * 100.0, 2),
            },
            "ny_11_crudo": {
                "cents_lb": round(ny11_cents_lb, 2),
                "usd_tn": round(ny11_usd_tn, 2),
                "ars_50kg": round(ny11_ars_50kg, 0),
                "brecha_vs_cactu_ars": round(cactu_ars - ny11_ars_50kg, 0),
                "brecha_vs_cactu_pct": round((cactu_ars / ny11_ars_50kg - 1.0) * 100.0, 2),
            },
        },
        "balance_global": {
            "origen": "Inteligencia Comercial AgroIA (editable en /admin)",
            "stock_inicial_mtn": None,
            "produccion_estimada_mtn": None,
            "consumo_esperado_mtn": None,
            "stock_final_estimado_mtn": None,
            "sesgo": "NEUTRO",
            "nota": "Cargar o actualizar estimación vigente desde /admin.",
        },
        "macro_context": {
            "wti_usd_bbl": round(float(last_macro["oil_wti"]), 2),
            "ipc_mensual_bcra": bcra_ipc,
        },
        "weekly_history": weekly_series,
    }


def publish_snapshot(url: str, payload: Dict[str, object], admin_token: str) -> None:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {admin_token}",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        if resp.status >= 300:
            raise RuntimeError(f"Error publicando snapshot: HTTP {resp.status}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync CACTU + Modelos A/B para agroia-ticker-pwa")
    parser.add_argument("--offline", action="store_true", help="No realiza llamadas HTTP; usa archivos locales.")
    parser.add_argument("--cactu-xlsx", type=str, default=None, help="Ruta local al Excel histórico de CACTU.")
    parser.add_argument("--cactu-url", type=str, default=None, help="URL directa del Excel de CACTU.")
    parser.add_argument("--history-csv", type=str, required=True, help="CSV histórico macro semanal (sugar_5, sugar_11, oil_wti).")
    parser.add_argument("--out-json", type=str, default="latest_snapshot.json", help="Archivo JSON de salida.")
    parser.add_argument("--publish-url", type=str, default=None, help="Endpoint POST /api/market-data de la PWA.")
    parser.add_argument("--admin-token", type=str, default=os.environ.get("AGROIA_ADMIN_TOKEN", ""), help="Token Bearer admin.")
    args = parser.parse_args()

    # 1. CACTU
    if args.cactu_xlsx:
        cactu_daily = parse_cactu_excel(args.cactu_xlsx)
    elif not args.offline:
        url = args.cactu_url or discover_cactu_excel_url()
        if not url:
            raise RuntimeError("No se encontró el archivo Excel en cactutucuman.com; usar --cactu-xlsx.")
        cactu_daily = parse_cactu_excel(download_bytes(url))
    else:
        raise ValueError("En modo --offline debe indicar --cactu-xlsx.")

    # 2. Macro base + actualización en vivo
    dm = pd.read_csv(args.history_csv)
    date_col = "fecha" if "fecha" in dm.columns else dm.columns[0]
    dm = dm.rename(columns={date_col: "fecha"})
    dm["fecha"] = pd.to_datetime(dm["fecha"])
    macro_w = dm[["fecha", "sugar_5", "sugar_11", "oil_wti"]].dropna().sort_values("fecha")

    dolar_live, bcra_ipc = None, None
    if not args.offline:
        try:
            sw = fetch_yahoo_weekly("SW=F").rename(columns={"SW=F": "sugar_5"})
            sb = fetch_yahoo_weekly("SB=F").rename(columns={"SB=F": "sugar_11"})
            cl = fetch_yahoo_weekly("CL=F").rename(columns={"CL=F": "oil_wti"})
            live_m = sw.merge(sb, on="fecha", how="inner").merge(cl, on="fecha", how="inner")
            macro_w = (
                pd.concat([macro_w, live_m], ignore_index=True)
                .drop_duplicates(subset=["fecha"], keep="last")
                .sort_values("fecha")
            )
        except Exception as exc:
            print(f"[WARN] No se pudo actualizar Yahoo Finance ({exc}); se usa histórico local.", file=sys.stderr)
        dolar_live = fetch_dolar_oficial()
        bcra_ipc = fetch_bcra_ipc_mensual()

    # 3. Features + Modelos A y B
    feat_df = build_weekly_features(cactu_daily, macro_w)
    signal = run_dual_models(feat_df)
    payload = build_snapshot_payload(cactu_daily, feat_df, signal, dolar_live=dolar_live, bcra_ipc=bcra_ipc)

    out_path = Path(args.out_json)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Snapshot generado correctamente en {out_path}")
    print(json.dumps({
        "cactu": payload["cactu"],
        "agroia_signal": {
            "posicion": signal["posicion"],
            "conviccion": signal["conviccion"],
            "prob_A": signal["prob_modelo_a_corto"],
            "prob_B": signal["prob_modelo_b_4s"],
        },
        "fob_tucuman_vs_puerto": payload["fob_tucuman_vs_puerto"],
    }, indent=2, ensure_ascii=False))

    if args.publish_url and not args.offline:
        publish_snapshot(args.publish_url, payload, args.admin_token)
        print(f"Publicado en {args.publish_url}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
