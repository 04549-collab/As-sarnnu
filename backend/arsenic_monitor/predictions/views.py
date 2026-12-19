from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from django.utils import timezone

from .models import MLModel, Prediction, PredictionJob
from .serializers import (
    MLModelSerializer,
    PredictionSerializer,
    PredictionJobSerializer,
    RunPredictionSerializer,
)
from .tasks import run_prediction_task


class MLModelViewSet(viewsets.ModelViewSet):
    """ViewSet for managing ML models."""
    
    queryset = MLModel.objects.all()
    serializer_class = MLModelSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['model_type', 'is_active']
    search_fields = ['name', 'description']
    ordering = ['-created_at']
    
    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        """Activate this model and deactivate others of same type."""
        model = self.get_object()
        MLModel.objects.filter(model_type=model.model_type, is_active=True).update(is_active=False)
        model.is_active = True
        model.save()
        return Response({'status': 'activated', 'model': model.id})
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get active models."""
        models = self.get_queryset().filter(is_active=True)
        serializer = self.get_serializer(models, many=True)
        return Response(serializer.data)


class PredictionViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for predictions (read-only, created via jobs)."""
    
    queryset = Prediction.objects.select_related('station', 'model').all()
    serializer_class = PredictionSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['station', 'model', 'risk_level']
    ordering = ['-generated_at']
    
    @action(detail=False, methods=['get'])
    def latest(self, request):
        """Get latest prediction for each station."""
        from django.db.models import Max
        latest_ids = Prediction.objects.values('station').annotate(
            max_generated=Max('generated_at')
        ).values('station', 'max_generated')
        
        queryset = Prediction.objects.filter(
            station_id=latest_ids[0]['station'],
            generated_at=latest_ids[0]['max_generated']
        ) if latest_ids else Prediction.objects.none()
        
        # Actually get all latest per station
        queryset = Prediction.objects.filter(
            id__in=Prediction.objects.values('station').annotate(
                max_id=Max('id')
            ).values('max_id')
        )
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def by_station(self, request):
        """Get predictions grouped by station."""
        station_id = request.query_params.get('station_id')
        queryset = self.get_queryset()
        if station_id:
            queryset = queryset.filter(station_id=station_id)
        
        predictions = queryset.order_by('station', '-generated_at')
        serializer = self.get_serializer(predictions, many=True)
        return Response(serializer.data)


class PredictionJobViewSet(viewsets.ModelViewSet):
    """ViewSet for managing prediction jobs."""
    
    queryset = PredictionJob.objects.select_related('station', 'model', 'prediction').all()
    serializer_class = PredictionJobSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['station', 'model', 'status']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return RunPredictionSerializer
        return PredictionJobSerializer
    
    def create(self, request, *args, **kwargs):
        """Start a new prediction job."""
        serializer = RunPredictionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        station_id = serializer.validated_data['station_id']
        model_type = serializer.validated_data['model_type']
        horizon_days = serializer.validated_data['horizon_days']
        include_confidence = serializer.validated_data['include_confidence']
        
        # Get active model of specified type
        try:
            model = MLModel.objects.get(model_type=model_type, is_active=True)
        except MLModel.DoesNotExist:
            return Response(
                {'error': f'No active model of type {model_type}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except MLModel.MultipleObjectsReturned:
            model = MLModel.objects.filter(model_type=model_type, is_active=True).first()
        
        # Create job
        job = PredictionJob.objects.create(
            station_id=station_id,
            model=model,
            horizon_days=horizon_days,
            include_confidence=include_confidence,
            status='pending',
        )
        
        # Start async task
        task = run_prediction_task.delay(job.id)
        job.celery_task_id = task.id
        job.status = 'running'
        job.started_at = timezone.now()
        job.save()
        
        return Response(PredictionJobSerializer(job).data, status=status.HTTP_202_ACCEPTED)
    
    @action(detail=True, methods=['get'])
    def status(self, request, pk=None):
        """Get job status."""
        job = self.get_object()
        return Response({
            'job_id': job.id,
            'status': job.status,
            'prediction_id': job.prediction_id,
            'error': job.error_message,
        })