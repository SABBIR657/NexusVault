import statistics

Z_SCORE_THRESHOLD = 2.5  # transactions beyond ~2.5 std devs from the mean are flagged
MIN_TRANSACTIONS_FOR_CHECK = 5  # can't compute a meaningful z-score from fewer than this


def detect_anomalies(transactions):
    """
    transactions: list of dicts with '_id', 'quantity', 'createdAt', 'type'
    (all transactions for one product, any type — stock_in/out/transfer).

    Flags individual transactions whose quantity is a statistical outlier
    relative to that product's own transaction history. This catches things
    like a stock-out of 500 units when every other transaction for that
    product has been 5-20 units — a likely data-entry error or shrinkage
    event, not normal sales variation.
    """
    if len(transactions) < MIN_TRANSACTIONS_FOR_CHECK:
        return {
            "anomalies": [],
            "dataPointsUsed": len(transactions),
            "note": f"Need at least {MIN_TRANSACTIONS_FOR_CHECK} transactions to check for anomalies.",
        }

    quantities = [t["quantity"] for t in transactions]
    mean = statistics.mean(quantities)
    stdev = statistics.pstdev(quantities)

    if stdev == 0:
        # Every transaction has been the same quantity — nothing to flag,
        # and division by zero would otherwise blow up the z-score calc.
        return {"anomalies": [], "dataPointsUsed": len(transactions), "note": None}

    anomalies = []
    for t in transactions:
        z = (t["quantity"] - mean) / stdev
        if abs(z) >= Z_SCORE_THRESHOLD:
            severity = "high" if abs(z) >= 4 else "medium"
            anomalies.append({
                "transactionId": str(t["_id"]),
                "date": t["createdAt"].isoformat() if hasattr(t["createdAt"], "isoformat") else str(t["createdAt"]),
                "type": t["type"],
                "quantity": t["quantity"],
                "zScore": round(z, 2),
                "severity": severity,
            })

    return {"anomalies": anomalies, "dataPointsUsed": len(transactions), "note": None}