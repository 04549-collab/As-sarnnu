"""
ASGI config for Arsenic Monitor project.
"""

import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'arsenic_monitor.settings.production')

application = get_asgi_application()