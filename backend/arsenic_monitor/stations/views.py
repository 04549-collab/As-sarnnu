from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db import models
from django.db.models import Q

from .models import Station, StationMetadata
from .serializers import StationSerializer, StationListSerializer, StationMetadataSerializer


class StationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing monitoring stations.
    
    list: List all stations with optional filtering
    retrieve: Get detailed station information including latest measurement
    create: Create a new station (admin only)
    update: Update station information (admin only)
    partial_update: Partially update station (admin only)
    destroy: Delete a station (admin only)
    """
    
    queryset = Station.objects.select_related('metadata').prefetch_related('measurements').all()
    serializer_class = StationSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['river', 'is_active', 'province']
    search_fields = ['id', 'name', 'river']
    ordering_fields = ['id', 'name', 'river', 'created_at']
    ordering = ['river', 'name']
    
    def get_serializer_class(self):
        if self.action == 'list':
            return StationListSerializer
        return StationSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filter by bounding box if provided
        bbox = self.request.query_params.get('bbox')
        if bbox:
            try:
                min_lon, min_lat, max_lon, max_lat = map(float, bbox.split(','))
                queryset = queryset.filter(
                    longitude__gte=min_lon,
                    longitude__lte=max_lon,
                    latitude__gte=min_lat,
                    latitude__lte=max_lat,
                )
            except ValueError:
                pass
        
        return queryset
    
    @action(detail=False, methods=['get'])
    def rivers(self, request):
        """Get list of unique rivers with station counts."""
        rivers = Station.objects.values('river').annotate(
            count=models.Count('id')
        ).order_by('river')
        return Response(rivers)
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active stations."""
        stations = self.get_queryset().filter(is_active=True)
        serializer = self.get_serializer(stations, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def measurements(self, request, pk=None):
        """Get measurements for a specific station."""
        station = self.get_object()
        from arsenic_monitor.measurements.models import Measurement
        from arsenic_monitor.measurements.serializers import MeasurementSerializer
        
        measurements = Measurement.objects.filter(station=station).order_by('-measured_at')
        
        # Apply pagination
        page = self.paginate_queryset(measurements)
        if page is not None:
            serializer = MeasurementSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = MeasurementSerializer(measurements, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def prediction(self, request, pk=None):
        """Get prediction for a specific station."""
        station = self.get_object()
        from arsenic_monitor.predictions.models import Prediction
        from arsenic_monitor.predictions.serializers import PredictionSerializer
        
        prediction = Prediction.objects.filter(station=station).order_by('-created_at').first()
        if prediction:
            serializer = PredictionSerializer(prediction)
            return Response(serializer.data)
        return Response({'detail': 'No prediction available'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'])
    def run_prediction(self, request, pk=None):
        """Trigger a new prediction for this station."""
        station = self.get_object()
        model_type = request.data.get('model_type', 'random_forest')
        
        from arsenic_monitor.predictions.tasks import run_prediction_task
        task = run_prediction_task.delay(station.id, model_type)
        
        return Response({
            'task_id': task.id,
            'status': 'started',
            'message': f'Prediction started for {station.name}'
        }, status=status.HTTP_202_ACCEPTED)


class StationMetadataViewSet(viewsets.ModelViewSet):
    """ViewSet for station metadata."""
    
    queryset = StationMetadata.objects.select_related('station').all()
    serializer_class = StationMetadataSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['station_type', 'owner']
    search_fields = ['station__name', 'station__id', 'contact_person']