from rest_framework import serializers
from .models import Station, StationMetadata


class StationMetadataSerializer(serializers.ModelSerializer):
    class Meta:
        model = StationMetadata
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class StationSerializer(serializers.ModelSerializer):
    metadata = StationMetadataSerializer(read_only=True)
    latest_measurement = serializers.SerializerMethodField()
    
    class Meta:
        model = Station
        fields = [
            'id', 'name', 'river', 'latitude', 'longitude',
            'province', 'district', 'subdistrict', 'is_active',
            'created_at', 'updated_at', 'metadata', 'latest_measurement',
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_latest_measurement(self, obj):
        from arsenic_monitor.measurements.models import Measurement
        from arsenic_monitor.measurements.serializers import MeasurementSerializer
        
        latest = Measurement.objects.filter(station=obj).order_by('-measured_at').first()
        if latest:
            return MeasurementSerializer(latest).data
        return None


class StationListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for listing stations."""
    
    class Meta:
        model = Station
        fields = ['id', 'name', 'river', 'latitude', 'longitude', 'is_active']