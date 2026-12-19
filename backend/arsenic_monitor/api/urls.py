from django.urls import path, include

urlpatterns = [
    path('', include('arsenic_monitor.stations.urls')),
    path('', include('arsenic_monitor.measurements.urls')),
    path('', include('arsenic_monitor.predictions.urls')),
    
    # Summary endpoints
    path('summary/', include('arsenic_monitor.api.summary_urls')),
]