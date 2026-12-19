from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MLModelViewSet, PredictionViewSet, PredictionJobViewSet

router = DefaultRouter()
router.register(r'models', MLModelViewSet, basename='ml-model')
router.register(r'', PredictionViewSet, basename='prediction')
router.register(r'jobs', PredictionJobViewSet, basename='prediction-job')

urlpatterns = [
    path('predictions/', include(router.urls)),
]