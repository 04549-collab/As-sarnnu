from django.apps import AppConfig


class MeasurementsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'arsenic_monitor.measurements'
    verbose_name = 'Measurements'