from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MeasurementViewSet, DataSourceViewSet, MeasurementBatchViewSet

router = DefaultRouter()
router.register(r'', MeasurementViewSet, basename='measurement')
router.register(r'sources', DataSourceViewSet, basename='data-source')
router.register(r'batches', MeasurementBatchViewSet, basename='measurement-batch')

urlpatterns = [
    path('measurements/', include(router.urls)),
]