from django.db import models
from django.conf import settings


class Station(models.Model):
    """Monitoring station for arsenic measurement."""
    
    id = models.CharField(max_length=20, primary_key=True)
    name = models.CharField(max_length=100)
    river = models.CharField(max_length=50)
    latitude = models.FloatField()
    longitude = models.FloatField()
    province = models.CharField(max_length=50, blank=True)
    district = models.CharField(max_length=50, blank=True)
    subdistrict = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_stations'
    )

    class Meta:
        db_table = 'stations'
        ordering = ['river', 'name']
        indexes = [
            models.Index(fields=['river']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        return f"{self.name} ({self.id})"

    @property
    def location(self):
        return [self.longitude, self.latitude]


class StationMetadata(models.Model):
    """Additional metadata for stations."""
    
    station = models.OneToOneField(
        Station,
        on_delete=models.CASCADE,
        related_name='metadata'
    )
    elevation = models.FloatField(null=True, blank=True, help_text='Elevation in meters')
    catchment_area = models.FloatField(null=True, blank=True, help_text='Catchment area in km²')
    station_type = models.CharField(max_length=50, blank=True, choices=[
        ('manual', 'Manual Sampling'),
        ('automatic', 'Automatic Station'),
        ('reference', 'Reference Station'),
    ])
    owner = models.CharField(max_length=100, blank=True)
    contact_person = models.CharField(max_length=100, blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)
    contact_email = models.EmailField(blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'station_metadata'

    def __str__(self):
        return f"Metadata for {self.station.name}"