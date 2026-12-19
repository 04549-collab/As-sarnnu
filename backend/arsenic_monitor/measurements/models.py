from django.db import models
from django.conf import settings
from arsenic_monitor.stations.models import Station


class Measurement(models.Model):
    """Arsenic and water quality measurement."""
    
    station = models.ForeignKey(
        Station,
        on_delete=models.PROTECT,
        related_name='measurements'
    )
    measured_at = models.DateTimeField(db_index=True)
    
    # Primary measurement
    arsenic_concentration = models.FloatField(help_text='Arsenic concentration in μg/L')
    
    # Water quality parameters
    ph = models.FloatField(null=True, blank=True, help_text='pH value')
    dissolved_oxygen = models.FloatField(null=True, blank=True, help_text='Dissolved oxygen in mg/L')
    temperature = models.FloatField(null=True, blank=True, help_text='Water temperature in °C')
    conductivity = models.FloatField(null=True, blank=True, help_text='Electrical conductivity in μS/cm')
    turbidity = models.FloatField(null=True, blank=True, help_text='Turbidity in NTU')
    flow_rate = models.FloatField(null=True, blank=True, help_text='Flow rate in m³/s')
    
    # Environmental conditions
    rainfall_1d = models.FloatField(null=True, blank=True, help_text='Rainfall in last 24h (mm)')
    rainfall_7d = models.FloatField(null=True, blank=True, help_text='Rainfall in last 7 days (mm)')
    air_temperature = models.FloatField(null=True, blank=True, help_text='Air temperature in °C')
    
    # Metadata
    season = models.CharField(max_length=10, choices=[
        ('dry', 'Dry Season'),
        ('wet', 'Wet Season'),
    ], db_index=True)
    sample_method = models.CharField(max_length=50, blank=True)
    lab_name = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    
    # Quality control
    is_validated = models.BooleanField(default=False)
    validated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='validated_measurements'
    )
    validated_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_measurements'
    )

    class Meta:
        db_table = 'measurements'
        ordering = ['-measured_at']
        indexes = [
            models.Index(fields=['station', '-measured_at']),
            models.Index(fields=['measured_at']),
            models.Index(fields=['season']),
            models.Index(fields=['arsenic_concentration']),
            models.Index(fields=['is_validated']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['station', 'measured_at'],
                name='unique_station_measurement'
            ),
        ]

    def __str__(self):
        return f"{self.station.name} - {self.measured_at:%Y-%m-%d %H:%M} - As: {self.arsenic_concentration} μg/L"

    @property
    def arsenic_status(self):
        """Get arsenic status based on thresholds."""
        if self.arsenic_concentration > 50:
            return 'exceeds_thai'
        elif self.arsenic_concentration > 10:
            return 'exceeds_who'
        return 'normal'

    @property
    def is_exceedance(self):
        return self.arsenic_concentration > 10


class DataSource(models.Model):
    """Track data sources for measurements."""
    
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    api_endpoint = models.URLField(blank=True)
    contact_email = models.EmailField(blank=True)
    is_active = models.BooleanField(default=True)
    last_sync = models.DateTimeField(null=True, blank=True)
    sync_frequency = models.CharField(max_length=20, choices=[
        ('hourly', 'Hourly'),
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
        ('manual', 'Manual'),
    ], default='manual')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'data_sources'

    def __str__(self):
        return self.name


class MeasurementBatch(models.Model):
    """Track batch imports of measurements."""
    
    source = models.ForeignKey(DataSource, on_delete=models.PROTECT)
    file_name = models.CharField(max_length=255)
    total_records = models.IntegerField(default=0)
    successful_records = models.IntegerField(default=0)
    failed_records = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ], default='pending')
    error_log = models.TextField(blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='import_batches'
    )

    class Meta:
        db_table = 'measurement_batches'
        ordering = ['-started_at']

    def __str__(self):
        return f"{self.source.name} - {self.file_name} ({self.status})"