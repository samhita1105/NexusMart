"""
NexusMart FastAPI Backend API
Serves DuckDB analytical queries on 31M+ transactions and hosts the ML Churn Prediction model.
Run with: uvicorn main:app --reload
"""

import os
import threading
from pathlib import Path
from pydantic import BaseModel
import pandas as pd
import duckdb
import joblib
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# Establish paths
BASE_DIR = Path(__file__).resolve().parent
GOLD_HM = BASE_DIR / "data" / "gold" / "hm"
GOLD_OLIST = BASE_DIR / "data" / "gold" / "olist"
BRONZE_OLIST = BASE_DIR / "data" / "bronze" / "olist"

app = FastAPI(
    title="NexusMart API",
    description="Backend API serving the NexusMart Retail Analytics Lakehouse",
    version="1.0.0"
)

# Enable CORS for frontend integrations (Vite dev server, Lovable/Bolt)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production environments
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global pipeline execution state
pipeline_state = {
    "status": "idle",  # idle, running, success, failed
    "error": None
}

class ChurnRequest(BaseModel):
    purchase_frequency: int
    avg_monetary_value: float
    customer_age: int
    active_club_member: bool
    fashion_news_subscriber: bool

def run_pipeline_task():
    global pipeline_state
    pipeline_state["status"] = "running"
    pipeline_state["error"] = None
    try:
        # Import and execute pipeline actions
        from src.silver_olist import create_olist_silver
        from src.gold_queries import create_gold_queries
        from src.gold_churn import train_churn_model
        from src.gold_recs import create_recommendations
        
        create_olist_silver()
        create_gold_queries()
        train_churn_model()
        create_recommendations()
        
        pipeline_state["status"] = "success"
    except Exception as e:
        pipeline_state["status"] = "failed"
        pipeline_state["error"] = str(e)

@app.get("/")
def read_root():
    """Welcome page with direction to Swagger docs."""
    return {
        "message": "Welcome to the NexusMart Retail Analytics API!",
        "interactive_docs": "/docs",
        "health_check": "/api/status"
    }

@app.get("/api/healthz")
@app.get("/api/status")
def get_api_status():
    """Verify backend health and dataset presence."""
    datasets_ready = (GOLD_HM / "revenue_by_group.parquet").exists()
    return {
        "status": "online",
        "datasets_ready": datasets_ready,
        "database_type": "DuckDB + Parquet"
    }

@app.get("/api/metrics")
def get_metrics():
    """Returns top-level KPIs gathered from H&M and Olist."""
    try:
        rev_path = GOLD_HM / "revenue_by_group.parquet"
        if not rev_path.exists():
            raise HTTPException(status_code=404, detail="Gold datasets not generated. Run pipeline.")
            
        rev_df = pd.read_parquet(rev_path)
        total_revenue = int(rev_df["total_revenue"].sum())
        total_transactions = int(rev_df["total_transactions"].sum())
        avg_price = float(rev_df["avg_price"].mean())
        
        # Olist delivery metrics
        delivery_path = GOLD_OLIST / "delivery_by_state.parquet"
        avg_delivery = 12.5 # Default fallback
        if delivery_path.exists():
            del_df = pd.read_parquet(delivery_path)
            avg_delivery = float(del_df["avg_delivery_days"].mean())

        return {
            "hm_total_revenue_sek": total_revenue,
            "hm_total_transactions": total_transactions,
            "hm_avg_price_sek": round(avg_price, 2),
            "olist_avg_delivery_days": round(avg_delivery, 1)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/revenue-by-group")
def get_revenue_by_group():
    """Fetch top product groups sorted by total revenue."""
    path = GOLD_HM / "revenue_by_group.parquet"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Data file not found")
    df = pd.read_parquet(path)
    df = df.rename(columns={
        "product_group_name": "group_name",
        "total_revenue": "revenue"
    })
    # Return top 15 groups
    return df.head(15).to_dict(orient="records")

@app.get("/api/monthly-trends")
def get_monthly_trends():
    """Fetch month-over-month revenue trends."""
    path = GOLD_HM / "monthly_trends.parquet"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Data file not found")
    df = pd.read_parquet(path)
    df = df.sort_values(by=["sale_year", "sale_month"])
    
    # Map months to names
    months_map = {1:"Jan", 2:"Feb", 3:"Mar", 4:"Apr", 5:"May", 6:"Jun", 7:"Jul", 8:"Aug", 9:"Sep", 10:"Oct", 11:"Nov", 12:"Dec"}
    df["month"] = df["sale_month"].map(months_map)
    df = df.rename(columns={
        "monthly_revenue": "revenue"
    })
    return df.to_dict(orient="records")

@app.get("/api/top-articles")
def get_top_articles():
    """Retrieve top 20 best-selling items."""
    path = GOLD_HM / "top_articles.parquet"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Data file not found")
    df = pd.read_parquet(path)
    df = df.rename(columns={
        "product_group_name": "product_group",
        "total_revenue": "revenue"
    })
    # Convert article_id to string to prevent frontend JS filter crash
    df["article_id"] = df["article_id"].astype(str)
    df["product_group"] = df["product_group"].fillna("Unknown")
    df["index_name"] = df["index_name"].fillna("Unknown")
    return df.to_dict(orient="records")

@app.get("/api/sales-by-channel")
def get_sales_by_channel():
    """Get sales channel breakdown."""
    path = GOLD_HM / "sales_by_channel.parquet"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Data file not found")
    df = pd.read_parquet(path)
    channel_map = {1: "Online Store", 2: "Retail Outlet"}
    df["channel_name"] = df["sales_channel_id"].map(channel_map).fillna("Other")
    return df.to_dict(orient="records")

@app.get("/api/delivery-by-state")
def get_delivery_by_state():
    """Get average logistics delivery times across Brazilian states."""
    path = GOLD_OLIST / "delivery_by_state.parquet"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Data file not found")
    df = pd.read_parquet(path)
    df = df.sort_values(by="avg_delivery_days")
    return df.to_dict(orient="records")

@app.get("/api/geolocation")
def get_geolocation_sample():
    """Get a light-weight coordinate list for geographic distribution maps."""
    geo_parquet = BRONZE_OLIST / "olist_geolocation_dataset.parquet"
    if not geo_parquet.exists():
         raise HTTPException(status_code=404, detail="Bronze geolocation dataset missing.")
    try:
        con = duckdb.connect()
        df = con.execute(f"""
            SELECT geolocation_lat as lat, geolocation_lng as lng 
            FROM read_parquet('{geo_parquet}')
            LIMIT 2000
        """).df()
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/predict-churn")
def predict_churn(req: ChurnRequest):
    """Predicts a customer's probability of churning based on RFM + demographics."""
    model_path = GOLD_HM / "churn_model.pkl"
    if not model_path.exists():
        raise HTTPException(status_code=404, detail="Trained churn model not found. Run pipeline.")
    
    try:
        model = joblib.load(model_path)
        
        # Arrange inputs matching trained feature order: 
        # ['frequency', 'avg_monetary', 'customer_age', 'is_club_active', 'news_regular']
        input_data = [[
            req.purchase_frequency,
            req.avg_monetary_value,
            req.customer_age,
            1 if req.active_club_member else 0,
            1 if req.fashion_news_subscriber else 0
        ]]
        
        probability = float(model.predict_proba(input_data)[0][1])
        prediction = int(model.predict(input_data)[0])
        
        return {
            "churn_prediction": prediction,
            "churn_probability": round(probability, 4),
            "risk_level": "High" if probability >= 0.7 else "Medium" if probability >= 0.4 else "Low"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/run-pipeline")
def trigger_pipeline(background_tasks: BackgroundTasks):
    """Trigger the data pipeline as an asynchronous background task."""
    global pipeline_state
    if pipeline_state["status"] == "running":
        return {"status": "already_running", "message": "Pipeline is currently executing."}
    
    background_tasks.add_task(run_pipeline_task)
    return {"status": "started", "message": "Lakehouse pipeline execution initiated."}

@app.get("/api/pipeline-status")
def get_pipeline_status():
    """Retrieve the current pipeline execution status."""
    return pipeline_state

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
