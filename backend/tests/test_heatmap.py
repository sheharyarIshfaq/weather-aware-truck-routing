from datetime import UTC, datetime

import pytest

from routing.services import heatmap
from routing.services.heatmap import HOURS, build_heatmap, corridor
from routing.services.routing import Route
from routing.services.weather import Forecast

DEPARTURE = datetime(2026, 12, 7, 12, 0, tzinfo=UTC)

ROUTE = Route([(-97.1, 32.1), (-97.4, 32.1)], [30_000.0], [1800.0], 'via I-20', '0')
OTHER = Route([(-97.1, 32.1), (-97.1, 32.4)], [30_000.0], [1800.0], 'via US 81', '1')


def test_corridor_covers_the_route_and_its_neighbours():
    points = corridor([ROUTE])
    assert (-97.0, 32.0) in points
    assert (-97.5, 32.0) in points
    assert (-98.0, 31.5) in points
    assert (-96.5, 32.5) in points
    assert len(points) == 12


def test_corridor_has_no_duplicates_across_routes():
    points = corridor([ROUTE, OTHER])
    assert len(points) == len(set(points))
    assert len(points) == 15


@pytest.fixture
def services(monkeypatch):
    def fake_forecasts(cells):
        winds = [5.0] * 10 + [50.0] * 10 + [5.0] * 20
        return {
            cell: Forecast(
                start=int(DEPARTURE.timestamp()),
                wind=winds,
                gust=winds,
                rain=[0.0] * len(winds),
                snow=[0.0] * len(winds),
            )
            for cell in cells
        }

    monkeypatch.setattr(heatmap, 'get_routes', lambda origin, destination: [ROUTE])
    monkeypatch.setattr(heatmap, 'forecasts', fake_forecasts)


def run(load_lb=20_000):
    return build_heatmap(
        origin=(-97.1, 32.1), destination=(-97.4, 32.1), departure=DEPARTURE, load_lb=load_lb
    )


def test_every_point_has_a_level_for_each_hour(services):
    result = run()
    assert len(result['points']) == len(result['levels']) == 12
    assert all(len(hours) == HOURS == 49 for hours in result['levels'])


def test_levels_follow_the_forecast_hour_by_hour(services):
    hours = run()['levels'][0]
    assert hours[9] == 0
    assert hours[10] == 3
    assert hours[19] == 3
    assert hours[20] == 0


def test_load_raises_the_level(services):
    assert run(load_lb=35_000)['levels'][0][10] == 4


def test_hours_past_the_forecast_are_empty(services):
    hours = run()['levels'][0]
    assert hours[39] == 0
    assert hours[40] is None
