from django.urls import path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db.models import Count, Avg, Min, Max
from django.utils import timezone
from datetime import timedelta

from arsenic_monitor.stations.models import Station
from arsenic_monitor.measurements.models import Measurement
from arsenic_monitor.predictions.models import Prediction


@api_view(['GET'])
@permission_classes([AllowAny])
def summary_view(request):
    """Get overall system summary."""
    now = timezone.now()
    
    # Station counts
    total_stations = Station.objects.count()
    active_stations = Station.objects.filter(is_active=True).count()
    
    # Latest measurements
    latest_measurements = Measurement.objects.filter(
        measured_at__gte=now - timedelta(days=7)
    ).select_related('station')
    
    measurement_count = latest_measurements.count()
    
    # Arsenic stats
    arsenic_stats = latest_measurements.aggregate(
        avg=Avg('arsenic_concentration'),
        min=Min('arsenic_concentration'),
        max=Max('arsenic_concentration'),
    )
    
    # Exceedances
    exceed_who = latest_measurements.filter(arsenic_concentration__gt=10).count()
    exceed_thai = latest_measurements.filter(arsenic_concentration__gt=50).count()
    
    # By river
    by_river = Station.objects.filter(is_active=True).values('river').annotate(
        station_count=Count('id'),
    ).order_by('river')
    
    # Latest prediction summary
    latest_predictions = Prediction.objects.filter(
        generated_at__gte=now - timedelta(days=1)
    )
    prediction_count = latest_predictions.count()
    
    risk_distribution = latest_predictions.values('risk_level').annotate(
        count=Count('id')
    )
    
    return Response({
        'stations': {
            'total': total_stations,
            'active': active_stations,
            'by_river': list(by_river),
        },
        'measurements': {
            'recent_count': measurement_count,
            'arsenic_stats': arsenic_stats,
            'exceedances': {
                'who_guideline_10': exceed_who,
                'thai_standard_50': exceed_thai,
            },
        },
        'predictions': {
            'recent_count': prediction_count,
            'risk_distribution': {item['risk_level']: item['count'] for item in risk_distribution},
        },
        'thresholds': {
            'who_guideline': 10.0,
            'thai_standard': 50.0,
            'irrigation_limit': 100.0,
            'aquatic_life': 150.0,
        },
        'generated_at': now.isoformat(),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def thresholds_view(request):
    """Get arsenic concentration thresholds."""
    return Response({
        'thresholds': {
            'who_guideline': 10.0,
            'thai_standard': 50.0,
            'irrigation_limit': 100.0,
            'aquatic_life': 150.0,
        },
        'units': 'μg/L',
        'description': {
            'who_guideline': 'WHO Drinking Water Guideline',
            'thai_standard': 'Thai Drinking Water Standard',
            'irrigation_limit': 'Irrigation Water Limit',
            'aquatic_life': 'Aquatic Life Protection',
        },
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def stations_geojson(request):
    """Get stations as GeoJSON for mapping."""
    stations = Station.objects.filter(is_active=True).values(
        'id', 'name', 'river', 'latitude', 'longitude', 'is_active'
    )
    
    features = []
    for s in stations:
        # Get latest measurement
        latest = Measurement.objects.filter(station_id=s['id']).order_by('-measured_at').first()
        arsenic = latest.arsenic_concentration if latest else None
        
        features.append({
            'type': 'Feature',
            'geometry': {
                'type': 'Point',
                'coordinates': [s['longitude'], s['latitude']],
            },
            'properties': {
                'id': s['id'],
                'name': s['name'],
                'river': s['river'],
                'arsenic': arsenic,
                'status': 'exceeds_thai' if arsenic and arsenic > 50 else 
                         'exceeds_who' if arsenic and arsenic > 10 else 
                         'normal' if arsenic else 'no_data',
            },
        })
    
    return Response({
        'type': 'FeatureCollection',
        'features': features,
    })


urlpatterns = [
    path('', summary_view, name='api-summary'),
    path('thresholds/', thresholds_view, name='api-thresholds'),
    path('stations.geojson', stations_geojson, name='stations-geojson'),
]