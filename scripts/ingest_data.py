#!/usr/bin/env python
"""Data ingestion script for arsenic monitoring data."""

import argparse
import sys
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from arsenic_monitor.utils.data_loader import save_processed_data
from arsenic_monitor.utils.config import load_config
import pandas as pd
import numpy as np


def generate_sample_data(n_samples: int = 1000) -> pd.DataFrame:
    """Generate sample monitoring data for testing."""
    np.random.seed(42)
    
    config = load_config()
    stations = config.get("data", {}).get("monitoring_stations", [])
    station_ids = [s["id"] for s in stations]
    
    data = []
    for i in range(n_samples):
        station = np.random.choice(station_ids)
        # Simulate seasonal variation
        month = np.random.randint(1, 13)
        is_dry_season = month in [11, 12, 1, 2, 3, 4]
        
        # Base arsenic level with seasonal variation
        base_arsenic = np.random.lognormal(mean=2.5, sigma=0.8)  # ~12 μg/L median
        if is_dry_season:
            base_arsenic *= 1.5  # Higher in dry season
        
        record = {
            "timestamp": pd.Timestamp("2024-01-01") + pd.Timedelta(days=np.random.randint(0, 365)),
            "station_id": station,
            "arsenic_concentration": round(base_arsenic, 2),
            "ph": round(np.random.normal(7.2, 0.5), 2),
            "dissolved_oxygen": round(np.random.normal(5.5, 1.2), 2),
            "temperature": round(np.random.normal(28, 3), 1),
            "conductivity": round(np.random.lognormal(5.5, 0.3), 1),
            "turbidity": round(np.random.lognormal(1.5, 0.8), 1),
            "rainfall_7d": round(np.random.exponential(10), 1),
            "flow_rate": round(np.random.lognormal(2.5, 0.5), 1),
        }
        data.append(record)
    
    df = pd.DataFrame(data)
    df["season"] = df["timestamp"].dt.month.apply(
        lambda m: "dry" if m in [11, 12, 1, 2, 3, 4] else "wet"
    )
    return df.sort_values(["station_id", "timestamp"]).reset_index(drop=True)


def main():
    parser = argparse.ArgumentParser(description="Ingest arsenic monitoring data")
    parser.add_argument("--source", choices=["sample", "pcd", "bma", "manual"], 
                       default="sample", help="Data source")
    parser.add_argument("--output", default="arsenic_monitoring_data", 
                       help="Output filename (without extension)")
    parser.add_argument("--samples", type=int, default=1000, 
                       help="Number of sample records to generate")
    
    args = parser.parse_args()
    
    if args.source == "sample":
        print(f"Generating {args.samples} sample records...")
        df = generate_sample_data(args.samples)
    else:
        print(f"Loading from {args.source}...")
        # TODO: Implement actual data source connectors
        df = generate_sample_data(args.samples)
    
    # Save processed data
    output_path = save_processed_data(df, args.output)
    print(f"Saved {len(df)} records to {output_path}")
    
    # Print summary
    print("\nData Summary:")
    print(f"  Stations: {df['station_id'].nunique()}")
    print(f"  Date range: {df['timestamp'].min()} to {df['timestamp'].max()}")
    print(f"  Arsenic range: {df['arsenic_concentration'].min():.2f} - {df['arsenic_concentration'].max():.2f} μg/L")
    print(f"  Mean arsenic: {df['arsenic_concentration'].mean():.2f} μg/L")
    print(f"  Exceeds WHO (10 μg/L): {(df['arsenic_concentration'] > 10).sum()} ({(df['arsenic_concentration'] > 10).mean()*100:.1f}%)")
    print(f"  Exceeds Thai std (50 μg/L): {(df['arsenic_concentration'] > 50).sum()} ({(df['arsenic_concentration'] > 50).mean()*100:.1f}%)")


if __name__ == "__main__":
    main()