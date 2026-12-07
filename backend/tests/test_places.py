import httpx
import pytest
import respx

from routing.services.places import (
    FORWARD_URL,
    REVERSE_URL,
    GeocodingError,
    place_name,
    search,
)


@pytest.fixture(autouse=True)
def mapbox_token(settings):
    settings.MAPBOX_TOKEN = 'test-token'


def feature(name, region_code, lon, lat, full_address=None):
    return {
        'type': 'Feature',
        'geometry': {'type': 'Point', 'coordinates': [lon, lat]},
        'properties': {
            'name': name,
            'full_address': full_address or f'{name}, Texas, United States',
            'context': {'region': {'name': 'Texas', 'region_code': region_code}},
        },
    }


def collection(*features):
    return httpx.Response(200, json={'type': 'FeatureCollection', 'features': list(features)})


@respx.mock
def test_search_returns_names_and_coordinates():
    mapbox = respx.get(FORWARD_URL).mock(return_value=collection(feature('Dallas', 'TX', -96.8, 32.78)))
    assert search('Dallas') == [{'name': 'Dallas, Texas, United States', 'lon': -96.8, 'lat': 32.78}]

    params = mapbox.calls.last.request.url.params
    assert params['q'] == 'Dallas'
    assert params['access_token'] == 'test-token'


@respx.mock
def test_search_with_no_matches_is_empty():
    respx.get(FORWARD_URL).mock(return_value=collection())
    assert search('Dnever') == []


@respx.mock
def test_search_is_cached_ignoring_case_and_spaces():
    mapbox = respx.get(FORWARD_URL).mock(return_value=collection(feature('Dallas', 'TX', -96.8, 32.78)))
    search('Dallas')
    search('  dallas ')
    assert mapbox.call_count == 1


@respx.mock
def test_search_errors():
    respx.get(FORWARD_URL).mock(return_value=httpx.Response(401))
    with pytest.raises(GeocodingError):
        search('Dallas')


@respx.mock
def test_place_name_is_city_and_state():
    respx.get(REVERSE_URL).mock(return_value=collection(feature('Raton', 'NM', -104.44, 36.9)))
    assert place_name(-104.44, 36.9) == 'Raton, NM'


@respx.mock
def test_place_name_is_cached_for_nearby_points():
    mapbox = respx.get(REVERSE_URL).mock(return_value=collection(feature('Raton', 'NM', -104.44, 36.9)))
    place_name(-104.44, 36.90)
    place_name(-104.43, 36.91)
    assert mapbox.call_count == 1


@respx.mock
def test_place_name_is_none_when_nothing_is_near():
    respx.get(REVERSE_URL).mock(return_value=collection())
    assert place_name(-110.0, 30.0) is None


@respx.mock
def test_place_name_is_none_when_the_service_fails():
    respx.get(REVERSE_URL).mock(return_value=httpx.Response(500))
    assert place_name(-104.44, 36.9) is None
