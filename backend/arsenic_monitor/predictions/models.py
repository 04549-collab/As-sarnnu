from django.db import models
from django.conf import settings
from arsenic_monitor.stations.models import Station


class MLModel(models.Model):
    """Machine learning model registry."""
    
    name = models.CharField(max_length=100)
    version = models.CharField(max_length=20)
    model_type = models.CharField(max_length=50, choices=[
        ('random_forest', 'Random Forest'),
        ('gradient_boosting', 'Gradient Boosting'),
        ('xgboost', 'XGBoost'),
        ('lightgbm', 'LightGBM'),
        ('ridge', 'Ridge Regression'),
        ('linear', 'Linear Regression'),
    ])
    
    # Model file
    model_file = models.FileField(upload_to='models/')
    scaler_file = models.FileField(upload_to='models/', null=True, blank=True)
    encoder_file = models.FileField(upload_to='models/', null=True, blank=True)
    
    # Features and target
    features = models.JSONField(help_text='List of feature names')
    target = models.CharField(max_length=100)
    
    # Training metrics
    train_rmse = models.FloatField(null=True, blank=True)
    train_mae = models.FloatField(null=True, blank=True)
    train_r2 = models.FloatField(null=True, blank=True)
    cv_rmse_mean = models.FloatField(null=True, blank=True)
    cv_rmse_std = models.FloatField(null=True, blank=True)
    
    # Metadata
    training_data_size = models.IntegerField(null=True, blank=True)
    training_date = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_models'
    )

    class Meta:
        db_table = 'ml_models'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['name', 'version'],
                name='unique_model_version'
            ),
        ]

    def __str__(self):
        return f"{self.name} v{self.version} ({self.model_type})"


class Prediction(models.Model):
    """Arsenic concentration prediction for a station."""
    
    station = models.ForeignKey(
        Station,
        on_delete=models.PROTECT,
        related_name='predictions'
    )
    model = models.ForeignKey(
        MLModel,
        on_delete=models.PROTECT,
        related_name='predictions'
    )
    
    # Current and historical values
    current_value = models.FloatField(help_text='Latest measured arsenic value (μg/L)')
    current_measured_at = models.DateTimeField()
    
    # Predictions
    predicted_1h = models.FloatField(null=True, blank=True, help_text='1 hour forecast')
    predicted_6h = models.FloatField(null=True, blank=True, help_text='6 hour forecast')
    predicted_12h = models.FloatField(null=True, blank=True, help_text='12 hour forecast')
    predicted_24h = models.FloatField(null=True, blank=True, help_text='24 hour forecast')
    predicted_48h = models.FloatField(null=True, blank=True, help_text='48 hour forecast')
    predicted_7d = models.FloatField(null=True, blank=True, help_text='7 day forecast')
    predicted_14d = models.FloatField(null=True, blank=True, help_text='14 day forecast')
    predicted_30d = models.FloatField(null=True, blank=True, help_text='30 day forecast')
    
    # Confidence intervals (95%)
    confidence_intervals = models.JSONField(
        default=dict,
        blank=True,
        help_text='Confidence intervals for each prediction horizon'
    )
    
    # Feature importance from model
    feature_importance = models.JSONField(
        default=list,
        blank=True,
        help_text='Feature importance scores'
    )
    
    # Model performance metrics
    model_accuracy = models.FloatField(null=True, blank=True)
    rmse = models.FloatField(null=True, blank=True)
    mae = models.FloatField(null=True, blank=True)
    
    # Risk assessment
    risk_level = models.CharField(max_length=20, choices=[
        ('safe', 'Safe'),
        ('moderate', 'Moderate Risk'),
        ('high', 'High Risk'),
        ('critical', 'Critical Risk'),
    ], default='moderate')
    
    # Metadata
    input_features = models.JSONField(default=dict, blank=True)
    generated_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'predictions'
        ordering = ['-generated_at']
        indexes = [
            models.Index(fields=['station', '-generated_at']),
            models.Index(fields=['model']),
        ]

    def __str__(self):
        return f"Prediction for {self.station.name} - {self.generated_at:%Y-%m-%d %H:%M}"

    def save(self, *args, **kwargs):
        # Set risk level based on 24h prediction
        if self.predicted_24h:
            if self.predicted_24h > 100:
                self.risk_level = 'critical'
            elif self.predicted_24h > 50:
                self.risk_level = 'high'
            elif self.predicted_24h > 10:
                self.risk_level = 'moderate'
            else:
                self.risk_level = 'safe'
        super().save(*args, **kwargs)


class PredictionJob(models.Model):
    """Track background prediction jobs."""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('running', 'Running'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    station = models.ForeignKey(
        Station,
        on_delete=models.PROTECT,
        related_name='prediction_jobs'
    )
    model = models.ForeignKey(
        MLModel,
        on_delete=models.PROTECT,
        related_name='jobs'
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    celery_task_id = models.CharField(max_length=100, blank=True)
    
    # Parameters
    horizon_days = models.IntegerField(default=7)
    include_confidence = models.BooleanField(default=True)
    
    # Results
    prediction = models.ForeignKey(
        Prediction,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='jobs'
    )
    error_message = models.TextField(blank=True)
    
    # Timing
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'prediction_jobs'
        ordering = ['-created_at']

    def __str__(self):
        return f"Job {self.id} - {self.station.name} - {self.status}"