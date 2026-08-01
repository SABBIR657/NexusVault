import pandas as pd
import numpy as np
from datetime import timedelta
from statsmodels.tsa.arima.model import ARIMA
import warnings
import math

warnings.filterwarnings("ignore")  # ARIMA is chatty about convergence — fine for a small demo dataset

MIN_POINTS_FOR_ARIMA = 14  # need at least 2 weeks of daily data for ARIMA to be meaningful


def build_daily_series(transactions):
    """
    transactions: list of dicts with 'createdAt' (datetime) and 'quantity' (number),
    already filtered to type == 'stock_out' for one product.
    Returns a pandas Series indexed by date, one row per calendar day (missing days = 0 sold).
    """
    if not transactions:
        return pd.Series(dtype=float)

    df = pd.DataFrame(transactions)
    df["date"] = pd.to_datetime(df["createdAt"]).dt.date
    daily = df.groupby("date")["quantity"].sum()

    full_range = pd.date_range(daily.index.min(), daily.index.max(), freq="D").date
    daily = daily.reindex(full_range, fill_value=0)
    return daily


def forecast_demand(transactions, horizon_days: int):
    """
    Returns (predictions, model_used) where predictions is a list of
    {"date": "YYYY-MM-DD", "units": float} for the next horizon_days,
    and model_used is "arima" or "moving_average" (so the API response is honest
    about which method produced the numbers).
    """
    series = build_daily_series(transactions)
    last_date = series.index.max() if len(series) else None

    if len(series) < MIN_POINTS_FOR_ARIMA:
        # Fallback: flat forecast based on the mean of whatever history exists.
        # Deliberately simple and honest rather than pretending ARIMA ran on too little data.
        avg = float(series.mean()) if len(series) else 0.0
        start = last_date if last_date is not None else pd.Timestamp.today().date()
        predictions = [
            {"date": str(start + timedelta(days=i + 1)), "units": round(max(avg, 0), 2)}
            for i in range(horizon_days)
        ]
        return predictions, "moving_average"

    values = series.values.astype(float)

    try:
        model = ARIMA(values, order=(1, 1, 1))
        fitted = model.fit()
        forecast_result = fitted.forecast(steps=horizon_days)
        predictions = [
            {"date": str(last_date + timedelta(days=i + 1)), "units": round(max(float(v), 0), 2)}
            for i, v in enumerate(forecast_result)
        ]
        return predictions, "arima"
    except Exception:
        # ARIMA can fail to converge on some series (e.g. all-zero or perfectly flat) —
        # fall back to the same moving-average method rather than erroring out.
        avg = float(series.mean())
        predictions = [
            {"date": str(last_date + timedelta(days=i + 1)), "units": round(max(avg, 0), 2)}
            for i in range(horizon_days)
        ]
        return predictions, "moving_average"


def compute_reorder_point(transactions, lead_time_days: int, service_level_z: float = 1.65):
    """
    Classic reorder-point formula:
        reorder_point = (avg daily demand * lead time) + safety stock
        safety_stock   = z * std_dev(daily demand) * sqrt(lead time)

    service_level_z = 1.65 corresponds to roughly a 95% service level
    (95% chance of not stocking out during the supplier's lead time) —
    a reasonable default for a retail demo; a real client might tune this
    per product category.
    """
    series = build_daily_series(transactions)

    if len(series) < 3:
        # Not enough history to compute a meaningful standard deviation —
        # be explicit about this rather than returning a false-confidence number.
        return {
            "reorderPoint": None,
            "safetyStock": None,
            "avgDailyDemand": None,
            "stdDailyDemand": None,
            "dataPointsUsed": len(series),
            "note": "Not enough transaction history to compute a reliable reorder point (need at least 3 days of data).",
        }

    avg_daily_demand = float(series.mean())
    std_daily_demand = float(series.std(ddof=0))  # population std — fine for a fixed historical window

    safety_stock = service_level_z * std_daily_demand * math.sqrt(lead_time_days)
    reorder_point = (avg_daily_demand * lead_time_days) + safety_stock

    return {
        "reorderPoint": round(max(reorder_point, 0), 1),
        "safetyStock": round(max(safety_stock, 0), 1),
        "avgDailyDemand": round(avg_daily_demand, 2),
        "stdDailyDemand": round(std_daily_demand, 2),
        "dataPointsUsed": len(series),
        "note": None,
    }