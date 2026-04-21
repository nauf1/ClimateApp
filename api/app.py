from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import numpy as np
from pathlib import Path

app = FastAPI(title="MetBoard API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data_processed"

DAILY_FILE = DATA_DIR / "weather_daily_dashboard_optimized.parquet"
MONTHLY_FILE = DATA_DIR / "weather_monthly_dashboard_optimized.parquet"


def safe_json(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    for col in df.columns:
        if pd.api.types.is_datetime64_any_dtype(df[col]):
            df[col] = df[col].dt.strftime("%Y-%m-%d")

    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.where(pd.notnull(df), None)
    return df


@app.get("/")
def root():
    return {
        "name": "MetBoard API",
        "endpoints": ["/docs", "/cities", "/weather", "/weather-monthly"],
    }


@app.get("/cities")
def get_cities(limit: int = Query(300, ge=1, le=5000)):
    if not DAILY_FILE.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {DAILY_FILE}")

    try:
        df = pd.read_parquet(
            DAILY_FILE,
            columns=["station_id", "city_name", "country", "continent"],
        )

        cities = (
            df.drop_duplicates(subset=["station_id", "city_name", "country", "continent"])
            .sort_values(["country", "city_name"])
            .head(limit)
        )

        return safe_json(cities).to_dict(orient="records")

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load cities: {str(e)}")


@app.get("/weather")
def get_weather(
    station_id: int | None = None,
    city_name: str | None = None,
    city: str | None = None,
    start: str | None = None,
    end: str | None = None,
    limit: int = Query(5000, ge=1, le=200000),
):
    if not DAILY_FILE.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {DAILY_FILE}")

    try:
        df = pd.read_parquet(DAILY_FILE)

        if "date" not in df.columns:
            raise HTTPException(status_code=500, detail="Column 'date' not found in daily file.")

        df["date"] = pd.to_datetime(df["date"], errors="coerce")

        selected_city = city_name or city

        if station_id is not None:
            df = df[df["station_id"] == station_id]

        if selected_city is not None:
            df = df[df["city_name"].astype(str).str.lower() == selected_city.lower()]

        if start is not None:
            start_date = pd.to_datetime(start, errors="coerce")
            if pd.isna(start_date):
                raise HTTPException(status_code=400, detail="Invalid start date format. Use YYYY-MM-DD.")
            df = df[df["date"] >= start_date]

        if end is not None:
            end_date = pd.to_datetime(end, errors="coerce")
            if pd.isna(end_date):
                raise HTTPException(status_code=400, detail="Invalid end date format. Use YYYY-MM-DD.")
            df = df[df["date"] <= end_date]

        if df.empty:
            return []

        df = df.sort_values("date", ascending=False).head(limit)


        return safe_json(df).to_dict(orient="records")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load weather data: {str(e)}")


@app.get("/weather-monthly")
def get_weather_monthly(
    station_id: int | None = None,
    city_name: str | None = None,
    city: str | None = None,
    start: str | None = None,
    end: str | None = None,
    limit: int = Query(2000, ge=1, le=100000),
):
    if not MONTHLY_FILE.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {MONTHLY_FILE}")

    try:
        df = pd.read_parquet(MONTHLY_FILE)

        if "month" not in df.columns:
            raise HTTPException(status_code=500, detail="Column 'month' not found in monthly file.")

        df["month"] = pd.to_datetime(df["month"], errors="coerce")

        selected_city = city_name or city

        if station_id is not None:
            df = df[df["station_id"] == station_id]

        if selected_city is not None:
            df = df[df["city_name"].astype(str).str.lower() == selected_city.lower()]

        if start is not None:
            start_date = pd.to_datetime(start, errors="coerce")
            if pd.isna(start_date):
                raise HTTPException(status_code=400, detail="Invalid start date format. Use YYYY-MM-DD.")
            df = df[df["month"] >= start_date]

        if end is not None:
            end_date = pd.to_datetime(end, errors="coerce")
            if pd.isna(end_date):
                raise HTTPException(status_code=400, detail="Invalid end date format. Use YYYY-MM-DD.")
            df = df[df["month"] <= end_date]

        if df.empty:
            return []

        df = df.sort_values("month").head(limit)

        return safe_json(df).to_dict(orient="records")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load monthly weather data: {str(e)}")