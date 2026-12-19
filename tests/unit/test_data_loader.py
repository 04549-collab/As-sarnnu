"""Unit tests for data loader utilities."""

import pytest
import pandas as pd
import tempfile
from pathlib import Path

from arsenic_monitor.utils.data_loader import (
    load_csv, load_excel, save_processed_data, load_processed_data
)


class TestDataLoader:
    """Tests for data loading functions."""
    
    def test_load_csv(self):
        """Test CSV loading."""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
            f.write("col1,col2,col3\n1,2,3\n4,5,6\n")
            f.flush()
            df = load_csv(f.name)
            assert len(df) == 2
            assert list(df.columns) == ["col1", "col2", "col3"]
        Path(f.name).unlink()
    
    def test_load_excel(self):
        """Test Excel loading."""
        with tempfile.NamedTemporaryFile(suffix='.xlsx', delete=False) as f:
            df = pd.DataFrame({"a": [1, 2], "b": [3, 4]})
            df.to_excel(f.name, index=False)
            loaded = load_excel(f.name)
            assert len(loaded) == 2
            assert list(loaded.columns) == ["a", "b"]
        Path(f.name).unlink()
    
    def test_save_and_load_processed_data(self):
        """Test saving and loading processed data."""
        df = pd.DataFrame({
            "timestamp": pd.date_range("2024-01-01", periods=5, freq="D"),
            "value": [1.0, 2.0, 3.0, 4.0, 5.0],
            "category": ["A", "B", "A", "B", "A"]
        })
        
        with tempfile.TemporaryDirectory() as tmpdir:
            # Save
            path = save_processed_data(df, "test_data", tmpdir)
            assert path.exists()
            assert path.suffix == ".parquet"
            
            # Load
            loaded = load_processed_data("test_data", tmpdir)
            assert len(loaded) == 5
            assert list(loaded.columns) == list(df.columns)
            pd.testing.assert_frame_equal(loaded.reset_index(drop=True), df)


class TestConfig:
    """Tests for configuration loading."""
    
    def test_load_config(self):
        """Test config loading."""
        from arsenic_monitor.utils.config import load_config
        config = load_config()
        assert "project" in config
        assert "data" in config
        assert "thresholds" in config
    
    def test_get_config(self):
        """Test getting specific config values."""
        from arsenic_monitor.utils.config import get_config
        assert get_config("project.name") == "arsenic-monitor-bangkok"
        assert get_config("thresholds.who_guideline") == 10.0
        assert get_config("nonexistent.key", "default") == "default"