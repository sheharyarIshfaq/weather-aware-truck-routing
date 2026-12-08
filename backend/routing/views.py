from django.shortcuts import render
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import GeocodeQuerySerializer, PlanRequestSerializer
from .services.heatmap import build_heatmap
from .services.places import GeocodingError, search
from .services.plan import NoForecast, build_plan
from .services.routing import NoRouteFound, RoutingError
from .services.weather import WeatherUnavailable

# Create your views here.

ERROR_STATUS = [
    (NoRouteFound, status.HTTP_422_UNPROCESSABLE_ENTITY),
    (NoForecast, status.HTTP_422_UNPROCESSABLE_ENTITY),
    (RoutingError, status.HTTP_502_BAD_GATEWAY),
    (WeatherUnavailable, status.HTTP_503_SERVICE_UNAVAILABLE),
]
KNOWN_ERRORS = tuple(kind for kind, _ in ERROR_STATUS)


class HealthView(APIView):
    def get(self, request):
        return Response({'status': 'ok'})


class PlanView(APIView):
    def post(self, request):
        trip = _trip(request)
        try:
            return Response(build_plan(**trip))
        except KNOWN_ERRORS as error:
            return _error_response(error)


class HeatmapView(APIView):
    def post(self, request):
        trip = _trip(request)
        del trip['interval_mi']
        try:
            return Response(build_heatmap(**trip))
        except KNOWN_ERRORS as error:
            return _error_response(error)


class GeocodeView(APIView):
    def get(self, request):
        params = GeocodeQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        try:
            return Response(search(params.validated_data['q']))
        except GeocodingError as error:
            return Response({'detail': str(error)}, status=status.HTTP_502_BAD_GATEWAY)


def _trip(request):
    params = PlanRequestSerializer(data=request.data)
    params.is_valid(raise_exception=True)
    data = params.validated_data
    return {
        'origin': (data['origin']['lon'], data['origin']['lat']),
        'destination': (data['destination']['lon'], data['destination']['lat']),
        'departure': data['departure'],
        'load_lb': data['load_lb'],
        'interval_mi': data['interval_mi'],
    }


def _error_response(error):
    code = next(code for kind, code in ERROR_STATUS if isinstance(error, kind))
    return Response({'detail': str(error)}, status=code)
