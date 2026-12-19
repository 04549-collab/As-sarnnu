"""Data loading utilities for various sources."""

import pandas as pd
from pathlib import Path
from typing import Optional


def load_csv(filepath: str | Path, **kwargs) -> pd.DataFrame:
    """Load CSV file with default settings."""
    return pd.read_csv(filepath, **kwargs)


def load_excel(filepath: str | Path, **kwargs) -> pd.DataFrame:
    """Load Excel file with default settings."""
    return pd.read_excel(filepath, **kwargs)


def load_geojson(filepath: str | Path) -> pd.DataFrame:
    """Load GeoJSON file."""
    import geopandas as gpd
    return gpd.read_file(filepath)


def save_processed_data(df: pd.DataFrame, filename: str, 
                         output_dir: str | Path = "data/processed") -> Path:
    """Save processed data to parquet format."""
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    filepath = output_path / f"{filename}.parquet"
    df.to_parquet(filepath, index=False)
    return filepath


def load_processed_data(filename: str, 
                        input_dir: str | Path = "data/processed") -> pd.DataFrame:
    """Load processed data from parquet format."""
    filepath = Path(input_dir) / f"{filename}.parquet"
    return pd.read_parquet(filepath)