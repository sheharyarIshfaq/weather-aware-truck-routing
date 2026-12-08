from django.urls import path

from .views import GeocodeView, HealthView, HeatmapView, PlanView

urlpatterns = [
    path('health', HealthView.as_view(), name='health'),
    path('geocode', GeocodeView.as_view(), name='geocode'),
    path('plan', PlanView.as_view(), name='plan'),
    path('heatmap', HeatmapView.as_view(), name='heatmap'),
]
