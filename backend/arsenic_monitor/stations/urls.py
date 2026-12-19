from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StationViewSet, StationMetadataViewSet

router = DefaultRouter()
router.register(r'', StationViewSet, basename='station')
router.register(r'metadata', StationMetadataViewSet, basename='station-metadata')

urlpatterns = [
    path('stations/', include(router.urls)),
]