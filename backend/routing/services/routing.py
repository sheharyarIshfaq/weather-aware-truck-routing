from dataclasses import dataclass, replace

import httpx
from django.conf import settings
from django.core.cache import cache

MAPBOX_DIRECTIONS_URL = 'https://api.mapbox.com/directions/v5/mapbox/driving/'
ROUTE_COUNT = 3
VIA_OFFSETS = (0.22, -0.22, 0.35, -0.35)
MAX_DETOUR = 1.35
MAX_OVERLAP = 0.8
OVERLAP_CELL_DEGREES = 0.05
CACHE_SECONDS = 60 * 60
TIMEOUT_S = 20


class RoutingError(Exception):
    pass


class NoRouteFound(RoutingError):
    pass


@dataclass(frozen=True)
class Route:
    coords: list
    distances_m: list
    durations_s: list
    via: str
    id: str = ''

    @property
    def distance_m(self):
        return sum(self.distances_m)

    @property
    def duration_s(self):
        return sum(self.durations_s)


def get_routes(origin, destination):
    key = 'routes:' + ':'.join(f'{value:.5f}' for value in (*origin, *destination))
    routes = cache.get(key)
    if routes is None:
        routes = _find_routes(origin, destination)
        cache.set(key, routes, CACHE_SECONDS)
    return routes


def _find_routes(origin, destination):
    routes = _directions([origin, destination])
    for via in _via_points(origin, destination):
        if len(routes) >= ROUTE_COUNT:
            break
        try:
            candidate = _directions([origin, via, destination])[0]
        except RoutingError:
            continue
        if _is_new_option(candidate, routes):
            routes.append(candidate)
    return [replace(route, id=str(i)) for i, route in enumerate(routes[:ROUTE_COUNT])]


def _via_points(origin, destination):
    mid_lon = (origin[0] + destination[0]) / 2
    mid_lat = (origin[1] + destination[1]) / 2
    d_lon = destination[0] - origin[0]
    d_lat = destination[1] - origin[1]
    return [(mid_lon - d_lat * k, mid_lat + d_lon * k) for k in VIA_OFFSETS]


def _is_new_option(candidate, routes):
    fastest = min(route.duration_s for route in routes)
    if candidate.duration_s > fastest * MAX_DETOUR:
        return False
    return all(_overlap(candidate, route) <= MAX_OVERLAP for route in routes)


def _overlap(a, b):
    cells_a = _cells(a)
    return len(cells_a & _cells(b)) / len(cells_a)


def _cells(route):
    return {
        (round(lon / OVERLAP_CELL_DEGREES), round(lat / OVERLAP_CELL_DEGREES)) for lon, lat in route.coords
    }


def _directions(points):
    if not settings.MAPBOX_TOKEN:
        raise RoutingError('MAPBOX_TOKEN is not set.')

    params = {
        'alternatives': 'true' if len(points) == 2 else 'false',
        'overview': 'full',
        'geometries': 'geojson',
        'annotations': 'distance,duration',
        'access_token': settings.MAPBOX_TOKEN,
    }
    if len(points) > 2:
        params['waypoints'] = f'0;{len(points) - 1}'

    path = ';'.join(f'{lon},{lat}' for lon, lat in points)
    data = _get_json(MAPBOX_DIRECTIONS_URL + path, params)
    if data.get('code') != 'Ok' or not data.get('routes'):
        raise NoRouteFound('No road route between these places.')
    return [_route(route) for route in data['routes']]


def _route(data):
    coords = [tuple(point) for point in data['geometry']['coordinates']]
    distances = [d for leg in data['legs'] for d in leg['annotation']['distance']]
    durations = [d for leg in data['legs'] for d in leg['annotation']['duration']]
    if len(distances) != len(coords) - 1:
        raise RoutingError('The routing service sent a route we could not read.')
    return Route(coords=coords, distances_m=distances, durations_s=durations, via=_via_text(data['legs']))


def _via_text(legs):
    names = []
    for leg in legs:
        for name in leg.get('summary', '').split(', '):
            if name and name not in names:
                names.append(name)
    return 'via ' + ' and '.join(names[:2]) if names else ''


def _get_json(url, params):
    try:
        response = httpx.get(url, params=params, timeout=TIMEOUT_S)
    except httpx.HTTPError as error:
        raise RoutingError('Could not reach the routing service.') from error

    if response.status_code in (401, 403):
        raise RoutingError('The routing service rejected the request. Check MAPBOX_TOKEN.')
    if response.status_code == 422:
        raise NoRouteFound('No road route between these places.')
    if response.is_error:
        raise RoutingError(f'The routing service returned an error ({response.status_code}).')
    return response.json()
