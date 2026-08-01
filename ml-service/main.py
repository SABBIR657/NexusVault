import os
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv
from anomaly import detect_anomalies

from forecasting import forecast_demand, compute_reorder_point

load_dotenv()

app = FastAPI(title="AIMS Forecasting Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # internal service, only ever called by the Express API — tighten if ever exposed publicly
    allow_methods=["*"],
    allow_headers=["*"],
)

client = MongoClient(os.getenv("MONGO_URI"))
db = client.get_default_database()


class ForecastRequest(BaseModel):
    productId: str
    horizonDays: int = 7


@app.get("/health")
def health():
    return {"status": "ok", "message": "Forecasting service is running"}


@app.post("/forecast")
def get_forecast(req: ForecastRequest):
    if not ObjectId.is_valid(req.productId):
        raise HTTPException(status_code=400, detail="Invalid productId")

    if req.horizonDays <= 0 or req.horizonDays > 90:
        raise HTTPException(status_code=400, detail="horizonDays must be between 1 and 90")

    transactions = list(
        db.transactions.find(
            {"product": ObjectId(req.productId), "type": "stock_out"},
            {"createdAt": 1, "quantity": 1},
        )
    )

    predictions, model_used = forecast_demand(transactions, req.horizonDays)

    return {
        "productId": req.productId,
        "horizonDays": req.horizonDays,
        "predictions": predictions,
        "modelVersion": model_used,
        "generatedAt": datetime.utcnow().isoformat(),
        "dataPointsUsed": len(transactions),
    }

class ReorderRequest(BaseModel):
    productId: str
    leadTimeDays: int = 7


@app.post("/reorder-point")
def get_reorder_point(req: ReorderRequest):
    if not ObjectId.is_valid(req.productId):
        raise HTTPException(status_code=400, detail="Invalid productId")

    transactions = list(
        db.transactions.find(
            {"product": ObjectId(req.productId), "type": "stock_out"},
            {"createdAt": 1, "quantity": 1},
        )
    )

    result = compute_reorder_point(transactions, req.leadTimeDays)
    return {"productId": req.productId, "leadTimeDays": req.leadTimeDays, **result}


class AnomalyRequest(BaseModel):
    productId: str


@app.post("/anomaly-check")
def check_anomalies(req: AnomalyRequest):
    if not ObjectId.is_valid(req.productId):
        raise HTTPException(status_code=400, detail="Invalid productId")

    transactions = list(
        db.transactions.find(
            {"product": ObjectId(req.productId)},
            {"createdAt": 1, "quantity": 1, "type": 1},
        )
    )

    result = detect_anomalies(transactions)
    return {"productId": req.productId, **result}