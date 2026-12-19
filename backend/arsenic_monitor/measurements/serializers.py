from rest_framework import serializers
from .models import Measurement, DataSource, MeasurementBatch
from arsenic_monitor.stations.serializers import StationListSerializer


class MeasurementSerializer(serializers.ModelSerializer):
    station = StationListSerializer(read_only=True)
    station_id = serializers.CharField(write_only=True)
    arsenic_status = serializers.CharField(read_only=True)
    is_exceedance = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = Measurement
        fields = [
            'id', 'station', 'station_id', 'measured_at',
            'arsenic_concentration', 'ph', 'dissolved_oxygen',
            'temperature', 'conductivity', 'turbidity', 'flow_rate',
            'rainfall_1d', 'rainfall_7d', 'air_temperature',
            'season', 'sample_method', 'lab_name', 'notes',
            'is_validated', 'validated_by', 'validated_at',
            'created_at', 'updated_at', 'arsenic_status', 'is_exceedance',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'arsenic_status', 'is_exceedance']
    
    def validate_station_id(self, value):
        from arsenic_monitor.stations.models import Station
        try:
            Station.objects.get(id=value)
        except Station.DoesNotExist:
            raise serializers.ValidationError(f"Station with id '{value}' does not exist.")
        return value
    
    def validate(self, attrs):
        # Ensure measured_at is timezone aware
        measured_at = attrs.get('measured_at')
        if measured_at and measured_at.tzinfo is None:
            from django.utils import timezone
            attrs['measured_at'] = timezone.make_aware(measured_at)
        return attrs


class MeasurementCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating measurements (allows bulk)."""
    
    class Meta:
        model = Measurement
        fields = [
            'station_id', 'measured_at',
            'arsenic_concentration', 'ph', 'dissolved_oxygen',
            'temperature', 'conductivity', 'turbidity', 'flow_rate',
            'rainfall_1d', 'rainfall_7d', 'air_temperature',
            'season', 'sample_method', 'lab_name', 'notes',
        ]
    
    def validate_season(self, value):
        if value not in ['dry', 'wet']:
            raise serializers.ValidationError("Season must be 'dry' or 'wet'.")
        return value


class DataSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DataSource
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at', 'last_sync']


class MeasurementBatchSerializer(serializers.ModelSerializer):
    source_name = serializers.CharField(source='source.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = MeasurementBatch
        fields = [
            'id', 'source', 'source_name', 'file_name',
            'total_records', 'successful_records', 'failed_records',
            'status', 'error_log', 'started_at', 'completed_at',
            'created_by', 'created_by_name',
        ]
        read_only_fields = ['id', 'started_at', 'completed_at', 'created_by']


class BulkMeasurementSerializer(serializers.Serializer):
    """Serializer for bulk measurement upload."""
    measurements = MeasurementCreateSerializer(many=True)
    source_id = serializers.IntegerField(required=False)
    
    def validate_measurements(self, value):
        if not value:
            raise serializers.ValidationError("At least one measurement is required.")
        if len(value) > 10000:
            raise serializers.ValidationError("Maximum 10,000 measurements per batch.")
        return value