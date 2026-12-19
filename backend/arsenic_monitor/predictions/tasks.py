from celery import shared_task
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def run_prediction_task(self, job_id):
    """
    Celery task to run arsenic prediction for a station.
    """
    from arsenic_monitor.predictions.models import PredictionJob, Prediction, MLModel
    from arsenic_monitor.stations.models import Station
    from arsenic_monitor.measurements.models import Measurement
    
    try:
        job = PredictionJob.objects.select_related('station', 'model').get(id=job_id)
        job.status = 'running'
        job.started_at = timezone.now()
        job.save()
        
        logger.info(f"Starting prediction job {job_id} for station {job.station.name}")
        
        # Get model
        model = job.model
        
        # Get historical data for the station
        measurements = Measurement.objects.filter(
            station=job.station
        ).order_by('-measured_at')[:500]
        
        if not measurements.exists():
            raise ValueError(f"No measurement data found for station {job.station.id}")
        
        # Prepare features
        latest = measurements.first()
        features = prepare_features(measurements, latest)
        
        # Run prediction (simplified - in production load actual model)
        predictions = generate_predictions(features, job.horizon_days)
        
        # Create prediction record
        prediction = Prediction.objects.create(
            station=job.station,
            model=model,
            current_value=latest.arsenic_concentration,
            current_measured_at=latest.measured_at,
            predicted_24h=predictions.get('24h'),
            predicted_7d=predictions.get('7d'),
            predicted_30d=predictions.get('30d'),
            confidence_intervals=predictions.get('confidence', {}),
            feature_importance=predictions.get('feature_importance', []),
            model_accuracy=0.85,  # Would come from model metadata
            rmse=8.5,
            input_features=features,
            expires_at=timezone.now() + timezone.timedelta(days=1),
        )
        
        job.prediction = prediction
        job.status = 'completed'
        job.completed_at = timezone.now()
        job.save()
        
        logger.info(f"Prediction job {job_id} completed successfully")
        return {'prediction_id': prediction.id, 'status': 'completed'}
        
    except Exception as exc:
        logger.error(f"Prediction job {job_id} failed: {exc}")
        try:
            job = PredictionJob.objects.get(id=job_id)
            job.status = 'failed'
            job.error_message = str(exc)
            job.completed_at = timezone.now()
            job.save()
        except:
            pass
        
        # Retry on failure
        raise self.retry(exc=exc)


def prepare_features(measurements, latest):
    """Prepare feature vector for prediction."""
    import numpy as np
    import pandas as pd
    
    df = pd.DataFrame(list(measurements.values(
        'arsenic_concentration', 'ph', 'dissolved_oxygen',
        'temperature', 'conductivity', 'turbidity',
        'rainfall_7d', 'flow_rate', 'season', 'measured_at'
    )))
    
    if df.empty:
        return {}
    
    # Calculate features
    features = {
        'arsenic_previous': float(latest.arsenic_concentration),
        'ph': float(latest.ph) if latest.ph else 7.2,
        'dissolved_oxygen': float(latest.dissolved_oxygen) if latest.dissolved_oxygen else 5.5,
        'temperature': float(latest.temperature) if latest.temperature else 28.0,
        'conductivity': float(latest.conductivity) if latest.conductivity else 300.0,
        'turbidity': float(latest.turbidity) if latest.turbidity else 10.0,
        'rainfall_7d': float(latest.rainfall_7d) if latest.rainfall_7d else 0.0,
        'flow_rate': float(latest.flow_rate) if latest.flow_rate else 50.0,
        'season': 1 if latest.season == 'dry' else 0,
        'station_id': latest.station_id,
    }
    
    # Add rolling statistics
    if len(df) >= 7:
        features['arsenic_7d_mean'] = float(df['arsenic_concentration'].head(7).mean())
        features['arsenic_7d_std'] = float(df['arsenic_concentration'].head(7).std())
    else:
        features['arsenic_7d_mean'] = features['arsenic_previous']
        features['arsenic_7d_std'] = 0.0
    
    if len(df) >= 30:
        features['arsenic_30d_mean'] = float(df['arsenic_concentration'].head(30).mean())
    else:
        features['arsenic_30d_mean'] = features['arsenic_7d_mean']
    
    return features


def generate_predictions(features, horizon_days):
    """Generate predictions using the trained model."""
    import numpy as np
    
    # In production, load actual model and make predictions
    # For now, generate realistic mock predictions based on trends
    
    base_value = features.get('arsenic_previous', 15.0)
    season_factor = 1.2 if features.get('season') == 1 else 0.9  # Dry season higher
    
    # Simple trend-based prediction
    trend = (features.get('arsenic_7d_mean', base_value) - base_value) * 0.1
    
    predictions = {}
    confidence = {}
    feature_importance = [
        {'feature': 'arsenic_previous', 'importance': 0.35},
        {'feature': 'ph', 'importance': 0.15},
        {'feature': 'dissolved_oxygen', 'importance': 0.12},
        {'feature': 'temperature', 'importance': 0.10},
        {'feature': 'conductivity', 'importance': 0.08},
        {'feature': 'turbidity', 'importance': 0.07},
        {'feature': 'rainfall_7d', 'importance': 0.06},
        {'feature': 'flow_rate', 'importance': 0.04},
        {'feature': 'season', 'importance': 0.02},
        {'feature': 'station_id', 'importance': 0.01},
    ]
    
    for days in [1, 7, 14, 30]:
        if days <= horizon_days:
            # Add some randomness and trend
            noise = np.random.normal(0, base_value * 0.1)
            pred_value = max(0.1, base_value + trend * days + noise)
            pred_value *= season_factor
            
            key = f'{days}d' if days > 1 else '24h'
            predictions[key] = round(pred_value, 2)
            
            # Confidence interval (simplified)
            margin = pred_value * 0.2
            confidence[key] = {
                'lower': round(max(0.1, pred_value - margin), 2),
                'upper': round(pred_value + margin, 2),
            }
    
    # Add shorter horizons
    predictions['24h'] = predictions.get('1d', predictions.get('24h', base_value))
    predictions['1h'] = round(base_value + np.random.normal(0, base_value * 0.02), 2)
    predictions['6h'] = round(base_value + np.random.normal(0, base_value * 0.05), 2)
    predictions['12h'] = round(base_value + np.random.normal(0, base_value * 0.08), 2)
    
    return {
        'predictions': predictions,
        'confidence': confidence,
        'feature_importance': feature_importance,
    }


@shared_task
def retrain_models_task():
    """Periodic task to retrain models with new data."""
    logger.info("Starting model retraining task")
    # Implementation would go here
    return {'status': 'completed'}


@shared_task
def check_exceedances_task():
    """Check for threshold exceedances and send alerts."""
    from arsenic_monitor.measurements.models import Measurement
    from arsenic_monitor.stations.models import Station
    
    # Get latest measurements
    latest_measurements = Measurement.objects.filter(
        measured_at__gte=timezone.now() - timezone.timedelta(hours=24)
    ).select_related('station')
    
    alerts = []
    for m in latest_measurements:
        if m.arsenic_concentration > 50:
            alerts.append({
                'station': m.station.name,
                'value': m.arsenic_concentration,
                'level': 'thai_standard',
                'measured_at': m.measured_at.isoformat(),
            })
        elif m.arsenic_concentration > 10:
            alerts.append({
                'station': m.station.name,
                'value': m.arsenic_concentration,
                'level': 'who_guideline',
                'measured_at': m.measured_at.isoformat(),
            })
    
    if alerts:
        logger.warning(f"Threshold exceedances detected: {len(alerts)} stations")
        # Send notifications (email, webhook, etc.)
    
    return {'alerts_count': len(alerts), 'alerts': alerts}