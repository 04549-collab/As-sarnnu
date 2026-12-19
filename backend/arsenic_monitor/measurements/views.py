from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Avg, Min, Max, Count, Q
from django.utils import timezone
from datetime import timedelta
import csv
import io

from .models import Measurement, DataSource, MeasurementBatch
from .serializers import (
    MeasurementSerializer, 
    MeasurementCreateSerializer,
    DataSourceSerializer,
    MeasurementBatchSerializer,
    BulkMeasurementSerializer,
)


class MeasurementViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing water quality measurements.
    
    list: List measurements with filtering, search, and pagination
    retrieve: Get a single measurement
    create: Create a new measurement
    bulk_create: Create multiple measurements at once
    import_csv: Import measurements from CSV file
    stats: Get statistical summary
    exceedances: Get measurements exceeding thresholds
    """
    
    queryset = Measurement.objects.select_related('station', 'validated_by').all()
    serializer_class = MeasurementSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'station': ['exact', 'in'],
        'station__river': ['exact', 'in'],
        'season': ['exact'],
        'is_validated': ['exact'],
        'measured_at': ['gte', 'lte', 'date'],
        'arsenic_concentration': ['gte', 'lte'],
    }
    search_fields = ['station__name', 'station__id', 'notes']
    ordering_fields = ['measured_at', 'arsenic_concentration', 'ph', 'created_at']
    ordering = ['-measured_at']
    
    def get_serializer_class(self):
        if self.action in ['create', 'bulk_create']:
            return MeasurementCreateSerializer
        return MeasurementSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Date range shortcuts
        date_range = self.request.query_params.get('date_range')
        if date_range:
            now = timezone.now()
            if date_range == 'today':
                queryset = queryset.filter(measured_at__date=now.date())
            elif date_range == 'week':
                queryset = queryset.filter(measured_at__gte=now - timedelta(days=7))
            elif date_range == 'month':
                queryset = queryset.filter(measured_at__gte=now - timedelta(days=30))
            elif date_range == 'year':
                queryset = queryset.filter(measured_at__gte=now - timedelta(days=365))
        
        return queryset
    
    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Create multiple measurements at once."""
        serializer = self.get_serializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)
        self.perform_bulk_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def perform_bulk_create(self, serializer):
        serializer.save()
    
    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def import_csv(self, request):
        """Import measurements from CSV file."""
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        source_id = request.data.get('source_id')
        source = None
        if source_id:
            try:
                source = DataSource.objects.get(id=source_id)
            except DataSource.DoesNotExist:
                return Response({'error': 'Invalid source_id'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Create batch record
        batch = MeasurementBatch.objects.create(
            source=source,
            file_name=file.name,
            status='processing',
            created_by=request.user if request.user.is_authenticated else None,
        )
        
        try:
            # Parse CSV
            decoded_file = file.read().decode('utf-8-sig')
            reader = csv.DictReader(io.StringIO(decoded_file))
            
            required_fields = ['station_id', 'measured_at', 'arsenic_concentration']
            for field in required_fields:
                if field not in reader.fieldnames:
                    batch.status = 'failed'
                    batch.error_log = f"Missing required column: {field}"
                    batch.save()
                    return Response({'error': f"Missing required column: {field}"}, status=status.HTTP_400_BAD_REQUEST)
            
            measurements_data = []
            errors = []
            
            for row_num, row in enumerate(reader, start=2):
                try:
                    data = {
                        'station_id': row['station_id'].strip(),
                        'measured_at': row['measured_at'].strip(),
                        'arsenic_concentration': float(row['arsenic_concentration']),
                    }
                    
                    # Optional fields
                    optional_fields = {
                        'ph': 'ph', 'dissolved_oxygen': 'dissolved_oxygen',
                        'temperature': 'temperature', 'conductivity': 'conductivity',
                        'turbidity': 'turbidity', 'flow_rate': 'flow_rate',
                        'rainfall_1d': 'rainfall_1d', 'rainfall_7d': 'rainfall_7d',
                        'air_temperature': 'air_temperature',
                        'season': 'season', 'sample_method': 'sample_method',
                        'lab_name': 'lab_name', 'notes': 'notes',
                    }
                    
                    for model_field, csv_field in optional_fields.items():
                        if csv_field in row and row[csv_field]:
                            try:
                                data[model_field] = float(row[csv_field]) if model_field != 'season' and model_field not in ['sample_method', 'lab_name', 'notes'] else row[csv_field]
                            except ValueError:
                                pass
                    
                    measurements_data.append(data)
                    
                except Exception as e:
                    errors.append(f"Row {row_num}: {str(e)}")
            
            # Validate and save
            serializer = MeasurementCreateSerializer(data=measurements_data, many=True)
            if serializer.is_valid():
                serializer.save()
                batch.successful_records = len(serializer.data)
                batch.failed_records = len(errors)
                batch.status = 'completed'
            else:
                batch.failed_records = len(measurements_data) + len(errors)
                batch.status = 'failed'
                errors.extend([f"Validation: {str(e)}" for e in serializer.errors])
            
            batch.total_records = len(measurements_data) + len(errors)
            batch.error_log = '\n'.join(errors) if errors else ''
            batch.completed_at = timezone.now()
            batch.save()
            
            return Response({
                'batch_id': batch.id,
                'total': batch.total_records,
                'successful': batch.successful_records,
                'failed': batch.failed_records,
                'errors': errors[:100],  # Limit errors returned
            }, status=status.HTTP_201_CREATED if batch.successful_records > 0 else status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            batch.status = 'failed'
            batch.error_log = str(e)
            batch.completed_at = timezone.now()
            batch.save()
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get statistical summary of measurements."""
        queryset = self.filter_queryset(self.get_queryset())
        
        stats = queryset.aggregate(
            count=Count('id'),
            avg_arsenic=Avg('arsenic_concentration'),
            min_arsenic=Min('arsenic_concentration'),
            max_arsenic=Max('arsenic_concentration'),
            avg_ph=Avg('ph'),
            avg_do=Avg('dissolved_oxygen'),
            avg_temp=Avg('temperature'),
        )
        
        # Exceedance counts
        exceed_who = queryset.filter(arsenic_concentration__gt=10).count()
        exceed_thai = queryset.filter(arsenic_concentration__gt=50).count()
        
        # By station
        by_station = queryset.values('station__id', 'station__name', 'station__river').annotate(
            count=Count('id'),
            avg_arsenic=Avg('arsenic_concentration'),
            max_arsenic=Max('arsenic_concentration'),
        ).order_by('-avg_arsenic')
        
        # By season
        by_season = queryset.values('season').annotate(
            count=Count('id'),
            avg_arsenic=Avg('arsenic_concentration'),
        )
        
        return Response({
            'summary': stats,
            'exceedances': {
                'who_guideline_10': exceed_who,
                'thai_standard_50': exceed_thai,
            },
            'by_station': list(by_station),
            'by_season': list(by_season),
        })
    
    @action(detail=False, methods=['get'])
    def exceedances(self, request):
        """Get measurements exceeding thresholds."""
        threshold = request.query_params.get('threshold', 'who')
        if threshold == 'thai':
            queryset = self.get_queryset().filter(arsenic_concentration__gt=50)
        else:
            queryset = self.get_queryset().filter(arsenic_concentration__gt=10)
        
        queryset = self.filter_queryset(queryset)
        
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class DataSourceViewSet(viewsets.ModelViewSet):
    """ViewSet for data sources."""
    
    queryset = DataSource.objects.all()
    serializer_class = DataSourceSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['is_active', 'sync_frequency']
    search_fields = ['name', 'description']


class MeasurementBatchViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for measurement import batches."""
    
    queryset = MeasurementBatch.objects.select_related('source', 'created_by').all()
    serializer_class = MeasurementBatchSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['source', 'status']
    ordering = ['-started_at']