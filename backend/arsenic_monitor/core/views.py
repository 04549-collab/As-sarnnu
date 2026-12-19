from django.db import connections
from django.core.cache import cache
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status


class HealthCheckView(APIView):
    """
    Health check endpoint for load balancers and monitoring.
    Returns 200 if the application is running.
    """
    permission_classes = []
    authentication_classes = []

    def get(self, request):
        return Response({
            'status': 'healthy',
            'service': 'arsenic-monitor-api',
            'version': '0.1.0',
        }, status=status.HTTP_200_OK)


class ReadinessCheckView(APIView):
    """
    Readiness check endpoint for Kubernetes.
    Returns 200 if the application is ready to serve traffic (DB, cache connected).
    """
    permission_classes = []
    authentication_classes = []

    def get(self, request):
        checks = {}
        overall_healthy = True

        # Check database
        try:
            db_conn = connections['default']
            db_conn.ensure_connection()
            checks['database'] = {'status': 'healthy', 'details': 'Connected'}
        except Exception as e:
            checks['database'] = {'status': 'unhealthy', 'details': str(e)}
            overall_healthy = False

        # Check cache
        try:
            cache.set('health_check', 'ok', 10)
            if cache.get('health_check') == 'ok':
                checks['cache'] = {'status': 'healthy', 'details': 'Connected'}
            else:
                checks['cache'] = {'status': 'unhealthy', 'details': 'Cache read/write failed'}
                overall_healthy = False
        except Exception as e:
            checks['cache'] = {'status': 'unhealthy', 'details': str(e)}
            overall_healthy = False

        http_status = status.HTTP_200_OK if overall_healthy else status.HTTP_503_SERVICE_UNAVAILABLE

        return Response({
            'status': 'ready' if overall_healthy else 'not_ready',
            'checks': checks,
        }, status=http_status)