from datetime import UTC, datetime

import pytest

from routing.services import plan
from routing.services.plan import NoForecast, build_plan
from routing.services.routing import Route
from routing.services.sampling import METERS_PER_MILE
from routing.services.weather import Forecast

DEPARTURE = datetime(2026, 12, 7, 12, 0, tzinfo=UTC)
LEG_M = 25 * METERS_PER_MILE

CALM = Route(
    [(-97.0, 32.0), (-98.0, 32.0), (-99.0, 32.0)], [LEG_M, LEG_M], [1800.0, 1800.0], 'via I-20', 'calm'
)
SLOW = Route(
    [(-97.0, 32.0), (-98.0, 33.0), (-99.0, 32.0)], [LEG_M, LEG_M], [3600.0, 3600.0], 'via US 80', 'slow'
)
STORM = Route(
    [(-97.0, 32.0), (-98.0, 36.0), (-99.0, 32.0)], [LEG_M, LEG_M], [1500.0, 1500.0], 'via I-40', 'storm'
)


def fake_forecasts(start=DEPARTURE, hours=72):
    def forecasts(cells):
        result = {}
        for lat, lon in cells:
            wind = 50.0 if lat >= 35 else 5.0
            result[(lat, lon)] = Forecast(
                start=int(start.timestamp()),
                wind=[wind] * hours,
                gust=[wind + 10] * hours,
                rain=[0.0] * hours,
                snow=[0.0] * hours,
            )
        return result

    return forecasts


@pytest.fixture
def services(monkeypatch):
    monkeypatch.setattr(plan, 'get_routes', lambda origin, destination: [STORM, SLOW, CALM])
    monkeypatch.setattr(plan, 'forecasts', fake_forecasts())
    monkeypatch.setattr(plan, 'place_name', lambda lon, lat: f'Town at {lon}, {lat}')


def run(load_lb=20_000, interval_mi=25):
    return build_plan(
        origin=(-97.0, 32.0),
        destination=(-99.0, 32.0),
        departure=DEPARTURE,
        load_lb=load_lb,
        interval_mi=interval_mi,
    )


def test_routes_come_back_safest_first(services):
    result = run()
    assert [r['id'] for r in result['routes']] == ['calm', 'slow', 'storm']
    assert [r['recommended'] for r in result['routes']] == [True, False, False]
    assert result['why'] == 'Same weather risk, shortest drive.'
    assert result['warning'] is None


def test_route_fields(services):
    calm = run()['routes'][0]
    assert calm['via'] == 'via I-20'
    assert calm['distance_mi'] == 50.0
    assert calm['duration_s'] == 3600.0
    assert calm['geometry'] == {
        'type': 'LineString',
        'coordinates': [[-97.0, 32.0], [-98.0, 32.0], [-99.0, 32.0]],
    }
    assert calm['summary']['avg_risk'] == 0


def test_checkpoints_carry_weather_risk_and_eta(services):
    storm = run()['routes'][2]
    middle = storm['checkpoints'][1]
    assert middle['mi'] == 25.0
    assert middle['eta'] == '2026-12-07T12:25:00Z'
    assert (middle['lon'], middle['lat']) == (-98.0, 36.0)
    assert (middle['wind'], middle['gust'], middle['rain'], middle['snow']) == (50.0, 60.0, 0.0, 0.0)
    assert middle['level'] == 'severe'
    assert middle['score'] == 3
    assert middle['cause'] == 'wind'
    assert storm['summary']['severe_mi'] == 25.0


def test_load_rule_is_applied(services):
    storm = run(load_lb=35_000)['routes'][2]
    assert storm['checkpoints'][1]['level'] == 'no_travel'
    assert storm['checkpoints'][1]['rule'] is not None
    assert storm['summary']['no_travel_mi'] == 25.0


def test_interval_controls_checkpoint_count(services):
    assert len(run(interval_mi=10)['routes'][0]['checkpoints']) == 6


def test_departure_outside_the_forecast_is_rejected(monkeypatch):
    monkeypatch.setattr(plan, 'get_routes', lambda origin, destination: [CALM])
    monkeypatch.setattr(plan, 'forecasts', fake_forecasts(start=datetime(2026, 12, 20, tzinfo=UTC)))
    with pytest.raises(NoForecast):
        run()


def test_stretches_group_checkpoints_and_name_the_worst_spot(services):
    storm = run()['routes'][2]
    assert storm['stretches'] == [
        {
            'level': 'low',
            'cause': None,
            'rule': None,
            'start_mi': 0.0,
            'end_mi': 25.0,
            'start_eta': '2026-12-07T12:00:00Z',
            'end_eta': '2026-12-07T12:25:00Z',
            'peak_index': 0,
            'place': 'Town at -97.0, 32.0',
        },
        {
            'level': 'severe',
            'cause': 'wind',
            'rule': None,
            'start_mi': 25.0,
            'end_mi': 50.0,
            'start_eta': '2026-12-07T12:25:00Z',
            'end_eta': '2026-12-07T12:50:00Z',
            'peak_index': 1,
            'place': 'Town at -98.0, 36.0',
        },
    ]
