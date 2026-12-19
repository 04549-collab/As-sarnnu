"""
WSGI config for Arsenic Monitor project.
"""

import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'arsenic_monitor.settings.production')

application = get_wsgi_application()