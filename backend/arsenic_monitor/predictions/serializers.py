from rest_framework import serializers
from .models import MLModel, Prediction, PredictionJob
from arsenic_monitor.stations.serializers import StationListSerializer


class MLModelSerializer(serializers.ModelSerializer):
    model_file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = MLModel
        fields = [
            'id', 'name', 'version', 'model_type',
            'model_file', 'model_file_url', 'scaler_file', 'encoder_file',
            'features', 'target',
            'train_rmse', 'train_mae', 'train_r2',
            'cv_rmse_mean', 'cv_rmse_std',
            'training_data_size', 'training_date',
            'is_active', 'description',
            'created_at', 'updated_at', 'created_by',
        ]
        read_only_fields = ['created_at', 'updated_at', 'model_file_url']
    
    def get_model_file_url(self, obj):
        if obj.model_file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.model_file.url)
        return None


class PredictionSerializer(serializers.ModelSerializer):
    station = StationListSerializer(read_only=True)
    model_name = serializers.CharField(source='model.name', read_only=True)
    model_version = serializers.CharField(source='model.version', read_only=True)
    
    class Meta:
        model = Prediction
        fields = [
            'id', 'station', 'model', 'model_name', 'model_version',
            'current_value', 'current_measured_at',
            'predicted_1h', 'predicted_6h', 'predicted_12h',
            'predicted_24h', 'predicted_48h', 'predicted_7d',
            'predicted_14d', 'predicted_30d',
            'confidence_intervals', 'feature_importance',
            'model_accuracy', 'rmse', 'mae',
            'risk_level', 'input_features',
            'generated_at', 'expires_at',
        ]
        read_only_fields = fields


class PredictionJobSerializer(serializers.ModelSerializer):
    station_name = serializers.CharField(source='station.name', read_only=True)
    model_name = serializers.CharField(source='model.name', read_only=True)
    
    class Meta:
        model = PredictionJob
        fields = [
            'id', 'station', 'station_name', 'model', 'model_name',
            'status', 'celery_task_id',
            'horizon_days', 'include_confidence',
            'prediction', 'error_message',
            'started_at', 'completed_at', 'created_at',
        ]
        read_only_fields = fields


class RunPredictionSerializer(serializers.Serializer):
    """Serializer for triggering a prediction."""
    station_id = serializers.CharField()
    model_type = serializers.ChoiceField(
        choices=['random_forest', 'gradient_boosting', 'ridge', 'linear'],
        default='random_forest'
    )
    horizon_days = serializers.IntegerField(min_value=1, max_value=30, default=7)
    include_confidence = serializers.BooleanField(default=True)
    
    def validate_station_id(self, value):
        from arsenic_monitor.stations.models import Station
        try:
            Station.objects.get(id=value)
        except Station.DoesNotExist:
            raise serializers.ValidationError(f"Station with id '{value}' does not exist.")
        return value