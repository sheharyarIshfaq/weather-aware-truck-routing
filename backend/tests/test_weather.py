from datetime import UTC, datetime

import httpx
import pytest
import respx

from routing.services import weather
from routing.services.weather import (
    OPEN_METEO_URL,
    Weather,
    WeatherUnavailable,
    cell_of,
    forecasts,
    weather_at,
)

START = datetime(2026, 12, 7, 16, 0, tzinfo=UTC)


def hourly(hours=3, wind=10.0, gust=20.0, rain=0.0, showers=0.0, snow=0.0):
    first = int(START.timestamp())
    return {
        'time': [first + h * 3600 for h in range(hours)],
        'wind_speed_10m': [wind + h for h in range(hours)],
        'wind_gusts_10m': [gust] * hours,
        'rain': [rain] * hours,
        'showers': [showers] * hours,
        'snowfall': [snow] * hours,
    }


def location(**kwargs):
    return {'hourly': hourly(**kwargs)}


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    monkeypatch.setattr(weather.time, 'sleep', lambda seconds: None)


def test_cells_snap_to_a_quarter_degree():
    assert cell_of(32.78, -96.79) == (32.75, -96.75)
    assert cell_of(32.90, -96.70) == (33.0, -96.75)


@respx.mock
def test_one_request_for_many_places_with_the_right_units():
    route = respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(200, json=[location(), location()]))
    result = forecasts([(32.75, -96.75), (33.0, -97.0)])

    assert len(result) == 2
    params = route.calls.last.request.url.params
    assert params['latitude'] == '32.75,33.0'
    assert params['longitude'] == '-96.75,-97.0'
    assert params['wind_speed_unit'] == 'mph'
    assert params['precipitation_unit'] == 'inch'


@respx.mock
def test_a_single_place_response_is_handled():
    respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(200, json=location()))
    assert (32.75, -96.75) in forecasts([(32.75, -96.75)])


@respx.mock
def test_forecasts_are_cached():
    route = respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(200, json=location()))
    forecasts([(32.75, -96.75)])
    forecasts([(32.75, -96.75)])
    assert route.call_count == 1


@respx.mock
def test_places_are_sent_in_batches_of_100():
    def reply(request):
        count = len(request.url.params['latitude'].split(','))
        return httpx.Response(200, json=[location() for _ in range(count)])

    route = respx.get(OPEN_METEO_URL).mock(side_effect=reply)
    result = forecasts([(float(i), 0.0) for i in range(150)])
    assert route.call_count == 2
    assert len(result) == 150


@respx.mock
def test_busy_service_is_retried():
    respx.get(OPEN_METEO_URL).mock(side_effect=[httpx.Response(429), httpx.Response(200, json=location())])
    assert forecasts([(32.75, -96.75)])


@respx.mock
def test_raises_when_the_service_keeps_failing():
    respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(429))
    with pytest.raises(WeatherUnavailable):
        forecasts([(32.75, -96.75)])


@respx.mock
def test_raises_on_server_error():
    respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(500))
    with pytest.raises(WeatherUnavailable):
        forecasts([(32.75, -96.75)])


@respx.mock
def test_raises_on_network_error():
    respx.get(OPEN_METEO_URL).mock(side_effect=httpx.ConnectError('down'))
    with pytest.raises(WeatherUnavailable):
        forecasts([(32.75, -96.75)])


def series(**kwargs):
    respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(200, json=location(**kwargs)))
    return forecasts([(32.75, -96.75)])[(32.75, -96.75)]


@respx.mock
def test_uses_the_nearest_hour():
    s = series()
    assert weather_at(s, datetime(2026, 12, 7, 16, 20, tzinfo=UTC)).wind == 10.0
    assert weather_at(s, datetime(2026, 12, 7, 16, 40, tzinfo=UTC)).wind == 11.0


@respx.mock
def test_no_forecast_outside_the_range():
    s = series(hours=3)
    assert weather_at(s, datetime(2026, 12, 7, 14, 0, tzinfo=UTC)) is None
    assert weather_at(s, datetime(2026, 12, 7, 20, 0, tzinfo=UTC)) is None


@respx.mock
def test_rain_is_rain_plus_showers():
    s = series(rain=0.07, showers=0.03, snow=0.6, gust=33.0)
    assert weather_at(s, START) == Weather(wind=10.0, gust=33.0, rain=0.1, snow=0.6)


@respx.mock
def test_missing_values_mean_no_forecast():
    data = location()
    data['hourly']['rain'][0] = None
    respx.get(OPEN_METEO_URL).mock(return_value=httpx.Response(200, json=data))
    s = forecasts([(32.75, -96.75)])[(32.75, -96.75)]
    assert weather_at(s, START) is None
