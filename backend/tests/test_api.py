import pytest
from rest_framework.test import APIClient

from routing import views
from routing.services.places import GeocodingError
from routing.services.plan import NoForecast
from routing.services.routing import NoRouteFound, RoutingError
from routing.services.weather import WeatherUnavailable

VALID = {
    'origin': {'lon': -96.8, 'lat': 32.78},
    'destination': {'lon': -104.99, 'lat': 39.74},
    'departure': '2026-12-07T12:00:00Z',
    'load_lb': 38000,
    'interval_mi': 25,
}


def post(body):
    return APIClient().post('/api/plan', body, format='json')


def test_valid_request_returns_the_plan(monkeypatch):
    received = {}

    def fake_build_plan(**kwargs):
        received.update(kwargs)
        return {'routes': [], 'why': '', 'warning': None}

    monkeypatch.setattr(views, 'build_plan', fake_build_plan)
    response = post(VALID)

    assert response.status_code == 200
    assert response.json() == {'routes': [], 'why': '', 'warning': None}
    assert received['origin'] == (-96.8, 32.78)
    assert received['destination'] == (-104.99, 39.74)
    assert received['departure'].isoformat() == '2026-12-07T12:00:00+00:00'
    assert received['load_lb'] == 38000
    assert received['interval_mi'] == 25


@pytest.mark.parametrize(
    'change',
    [
        {'interval_mi': 30},
        {'load_lb': -1},
        {'departure': 'tomorrow'},
        {'origin': {'lon': 200, 'lat': 32.78}},
        {'destination': {'lon': -96.8, 'lat': 32.78}},
    ],
    ids=['interval', 'negative-load', 'departure', 'longitude', 'same-place'],
)
def test_invalid_input_is_a_400(change):
    assert post({**VALID, **change}).status_code == 400


def test_missing_fields_are_a_400():
    assert post({}).status_code == 400


@pytest.mark.parametrize(
    'error, status',
    [
        (NoRouteFound('No road route between these places.'), 422),
        (NoForecast('No forecast for this departure time.'), 422),
        (RoutingError('Could not reach the routing service.'), 502),
        (WeatherUnavailable('The weather service is busy.'), 503),
    ],
)
def test_service_errors_become_clear_responses(monkeypatch, error, status):
    def failing_build_plan(**kwargs):
        raise error

    monkeypatch.setattr(views, 'build_plan', failing_build_plan)
    response = post(VALID)
    assert response.status_code == status
    assert response.json() == {'detail': str(error)}


def test_geocode_returns_matches(monkeypatch):
    monkeypatch.setattr(views, 'search', lambda q: [{'name': f'{q}, Texas', 'lon': -96.8, 'lat': 32.78}])
    response = APIClient().get('/api/geocode', {'q': 'Dallas'})
    assert response.status_code == 200
    assert response.json() == [{'name': 'Dallas, Texas', 'lon': -96.8, 'lat': 32.78}]


@pytest.mark.parametrize('query', [{}, {'q': ''}, {'q': 'x' * 101}])
def test_geocode_needs_a_short_query(query):
    assert APIClient().get('/api/geocode', query).status_code == 400


def test_geocode_service_error_is_a_502(monkeypatch):
    def failing_search(q):
        raise GeocodingError('Could not reach the place search service.')

    monkeypatch.setattr(views, 'search', failing_search)
    assert APIClient().get('/api/geocode', {'q': 'Dallas'}).status_code == 502


def test_heatmap_takes_the_same_input_as_the_plan(monkeypatch):
    received = {}

    def fake_build_heatmap(**kwargs):
        received.update(kwargs)
        return {'points': [[-97.0, 32.0]], 'levels': [[0] * 49]}

    monkeypatch.setattr(views, 'build_heatmap', fake_build_heatmap)
    response = APIClient().post('/api/heatmap', VALID, format='json')

    assert response.status_code == 200
    assert response.json()['points'] == [[-97.0, 32.0]]
    assert set(received) == {'origin', 'destination', 'departure', 'load_lb'}


def test_heatmap_validates_input():
    assert APIClient().post('/api/heatmap', {}, format='json').status_code == 400


def test_heatmap_service_error_is_a_503(monkeypatch):
    def failing_build_heatmap(**kwargs):
        raise WeatherUnavailable('The weather service is busy.')

    monkeypatch.setattr(views, 'build_heatmap', failing_build_heatmap)
    assert APIClient().post('/api/heatmap', VALID, format='json').status_code == 503


def test_health_is_ok():
    response = APIClient().get('/api/health')
    assert response.status_code == 200
    assert response.json() == {'status': 'ok'}
