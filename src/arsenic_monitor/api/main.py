"""FastAPI application for Arsenic Monitor API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from arsenic_monitor.utils.config import load_config


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    app.state.config = load_config()
    yield
    # Shutdown
    pass


app = FastAPI(
    title="Arsenic Monitor API",
    description="API for Bangkok River Arsenic Contamination Monitoring",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "message": "Arsenic Monitor API",
        "version": "0.1.0",
        "status": "operational"
    }


@app.get("/health")
async def health_check():
    """Detailed health check."""
    return {"status": "healthy"}


@app.get("/stations")
async def get_stations():
    """Get all monitoring stations."""
    config = app.state.config
    stations = config.get("data", {}).get("monitoring_stations", [])
    return {"stations": stations}


@app.get("/thresholds")
async def get_thresholds():
    """Get arsenic concentration thresholds."""
    config = app.state.config
    thresholds = config.get("thresholds", {})
    return {"thresholds": thresholds}


# Import and include routers
# from arsenic_monitor.api.routes import data, predictions, stations
# app.include_router(data.router, prefix="/api/v1/data", tags=["data"])
# app.include_router(predictions.router, prefix="/api/v1/predictions", tags=["predictions"])
# app.include_router(stations.router, prefix="/api/v1/stations", tags=["stations"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)