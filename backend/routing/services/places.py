from urllib.parse import quote

import httpx
from django.conf import settings
from django.core.cache import cache

FORWARD_URL = 'https://api.mapbox.com/search/geocode/v6/forward'
REVERSE_URL = 'https://api.mapbox.com/search/geocode/v6/reverse'
SEARCH_LIMIT = 5
PLACE_CELL_DEGREES = 0.1
CACHE_SECONDS = 24 * 60 * 60
TIMEOUT_S = 10


class GeocodingError(Exception):
    pass


def search(query):
    query = query.strip()
    key = f'search:{quote(query.lower())}'
    results = cache.get(key)
    if results is None:
        data = _get_json(FORWARD_URL, {'q': query, 'limit': SEARCH_LIMIT})
        results = [_search_result(feature) for feature in data['features']]
        cache.set(key, results, CACHE_SECONDS)
    return results


def place_name(lon, lat):
    lon, lat = _snap(lon), _snap(lat)
    key = f'place:{lon}:{lat}'
    if key in cache:
        return cache.get(key)

    try:
        data = _get_json(REVERSE_URL, {'longitude': lon, 'latitude': lat, 'types': 'place', 'limit': 1})
    except GeocodingError:
        return None
    name = _city_and_state(data['features'][0]) if data['features'] else None
    cache.set(key, name, CACHE_SECONDS)
    return name


def _search_result(feature):
    lon, lat = feature['geometry']['coordinates']
    properties = feature['properties']
    return {'name': properties.get('full_address') or properties['name'], 'lon': lon, 'lat': lat}


def _city_and_state(feature):
    properties = feature['properties']
    region = properties.get('context', {}).get('region', {})
    state = region.get('region_code') or region.get('name')
    return f'{properties["name"]}, {state}' if state else properties['name']


def _snap(value):
    return round(round(value / PLACE_CELL_DEGREES) * PLACE_CELL_DEGREES, 1)


def _get_json(url, params):
    if not settings.MAPBOX_TOKEN:
        raise GeocodingError('MAPBOX_TOKEN is not set.')
    try:
        response = httpx.get(url, params={**params, 'access_token': settings.MAPBOX_TOKEN}, timeout=TIMEOUT_S)
    except httpx.HTTPError as error:
        raise GeocodingError('Could not reach the place search service.') from error
    if response.is_error:
        raise GeocodingError(f'The place search service returned an error ({response.status_code}).')
    return response.json()
