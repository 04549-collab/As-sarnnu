"""Configuration loader."""

import yaml
from pathlib import Path
from typing import Any, Dict, Optional


_config_cache: Optional[Dict[str, Any]] = None


def load_config(config_path: str | Path = "config/settings.yaml") -> Dict[str, Any]:
    """Load configuration from YAML file with caching."""
    global _config_cache
    
    if _config_cache is not None:
        return _config_cache
    
    path = Path(config_path)
    if not path.is_absolute():
        # Find project root
        current = Path.cwd()
        while current != current.parent:
            if (current / config_path).exists():
                path = current / config_path
                break
            current = current.parent
    
    if not path.exists():
        raise FileNotFoundError(f"Config file not found: {config_path}")
    
    with open(path, "r", encoding="utf-8") as f:
        _config_cache = yaml.safe_load(f)
    
    return _config_cache


def get_config(key: str, default: Any = None) -> Any:
    """Get a specific configuration value by dot-notation key."""
    config = load_config()
    keys = key.split(".")
    value = config
    
    for k in keys:
        if isinstance(value, dict):
            value = value.get(k)
        else:
            return default
        if value is None:
            return default
    
    return value


def reload_config() -> Dict[str, Any]:
    """Force reload configuration from file."""
    global _config_cache
    _config_cache = None
    return load_config()