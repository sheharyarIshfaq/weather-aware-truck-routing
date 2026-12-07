from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict

from .places import place_name
from .recommend import ScoredRoute, explain, rank, summarize, warning
from .risk import classify
from .routing import get_routes
from .sampling import METERS_PER_MILE, checkpoints
from .stretches import stretches
from .weather import cell_of, forecasts, weather_at


class NoForecast(Exception):
    pass


def build_plan(origin, destination, departure, load_lb, interval_mi):
    routes = get_routes(origin, destination)
    stops = {
        route.id: checkpoints(route.coords, route.distances_m, route.durations_s, interval_mi, departure)
        for route in routes
    }
    weather = forecasts(
        [cell_of(stop.lat, stop.lon) for route_stops in stops.values() for stop in route_stops]
    )

    rows = {route.id: [_assess(stop, weather, load_lb) for stop in stops[route.id]] for route in routes}
    groups = {route.id: stretches(rows[route.id]) for route in routes}
    names = _place_names([group.peak[0] for route_groups in groups.values() for group in route_groups])

    ranked = rank([_score(route, rows[route.id]) for route in routes])
    by_id = {route.id: route for route in routes}
    return {
        'routes': [
            {
                **_route_json(by_id[scored.id], rows[scored.id], scored.summary, recommended=i == 0),
                'stretches': [_stretch_json(group, rows[scored.id], names) for group in groups[scored.id]],
            }
            for i, scored in enumerate(ranked)
        ],
        'why': explain(ranked),
        'warning': warning(ranked),
    }


def _assess(stop, weather, load_lb):
    conditions = weather_at(weather[cell_of(stop.lat, stop.lon)], stop.eta)
    if conditions is None:
        raise NoForecast('No forecast for this departure time. Pick a time in the next 15 days.')
    return stop, conditions, classify(conditions.wind, conditions.rain, conditions.snow, load_lb)


def _score(route, rows):
    summary = summarize([(stop.mi, risk.level) for stop, _, risk in rows])
    return ScoredRoute(route.id, route.duration_s, summary)


def _place_names(stops):
    points = list(dict.fromkeys((stop.lon, stop.lat) for stop in stops))
    with ThreadPoolExecutor(max_workers=8) as pool:
        return dict(zip(points, pool.map(lambda point: place_name(*point), points), strict=True))


def _route_json(route, rows, summary, recommended):
    return {
        'id': route.id,
        'recommended': recommended,
        'via': route.via,
        'distance_mi': round(route.distance_m / METERS_PER_MILE, 1),
        'duration_s': round(route.duration_s),
        'geometry': {
            'type': 'LineString',
            'coordinates': [[round(lon, 5), round(lat, 5)] for lon, lat in route.coords],
        },
        'summary': asdict(summary),
        'checkpoints': [_checkpoint_json(stop, conditions, risk) for stop, conditions, risk in rows],
    }


def _checkpoint_json(stop, conditions, risk):
    return {
        'mi': round(stop.mi, 1),
        'eta': _iso(stop.eta),
        'lon': round(stop.lon, 5),
        'lat': round(stop.lat, 5),
        'wind': conditions.wind,
        'gust': conditions.gust,
        'rain': conditions.rain,
        'snow': conditions.snow,
        'level': risk.level.name.lower(),
        'score': int(risk.level),
        'cause': risk.cause,
        'rule': risk.rule,
    }


def _stretch_json(group, rows, names):
    peak_stop = group.peak[0]
    return {
        'level': group.level.name.lower(),
        'cause': group.cause,
        'rule': group.rule,
        'start_mi': round(group.start.mi, 1),
        'end_mi': round(group.end.mi, 1),
        'start_eta': _iso(group.start.eta),
        'end_eta': _iso(group.end.eta),
        'peak_index': next(i for i, row in enumerate(rows) if row is group.peak),
        'place': names[(peak_stop.lon, peak_stop.lat)],
    }


def _iso(moment):
    return moment.replace(microsecond=0).isoformat().replace('+00:00', 'Z')
