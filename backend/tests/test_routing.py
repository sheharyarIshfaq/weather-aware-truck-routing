import httpx
import pytest
import respx

from routing.services.routing import MAPBOX_DIRECTIONS_URL, RoutingError, get_routes

ORIGIN = (-96.8, 32.78)
DESTINATION = (-104.99, 39.74)

A = [ORIGIN, (-100.0, 36.0), DESTINATION]
B = [ORIGIN, (-98.0, 38.0), DESTINATION]
C = [ORIGIN, (-102.0, 34.0), DESTINATION]
D = [ORIGIN, (-99.0, 40.0), DESTINATION]


@pytest.fixture(autouse=True)
def mapbox_token(settings):
    settings.MAPBOX_TOKEN = 'test-token'


def mapbox_route(coords, seconds=600.0, summary='I-35, US 287'):
    segments = len(coords) - 1
    return {
        'distance': 1000.0 * segments,
        'duration': seconds * segments,
        'geometry': {'type': 'LineString', 'coordinates': [list(c) for c in coords]},
        'legs': [
            {
                'summary': summary,
                'annotation': {'distance': [1000.0] * segments, 'duration': [seconds] * segments},
            }
        ],
    }


def ok(*routes):
    return httpx.Response(200, json={'code': 'Ok', 'routes': list(routes)})


def no_route():
    return httpx.Response(200, json={'code': 'NoRoute', 'routes': []})


def mock_mapbox(direct, via=()):
    via = iter(via)

    def reply(request):
        stops = request.url.path.rsplit('/', 1)[-1].count(';') + 1
        return direct if stops == 2 else next(via)

    return respx.get(url__startswith=MAPBOX_DIRECTIONS_URL).mock(side_effect=reply)


@respx.mock
def test_three_routes_from_one_call():
    mapbox = mock_mapbox(ok(mapbox_route(A), mapbox_route(B), mapbox_route(C)))
    routes = get_routes(ORIGIN, DESTINATION)

    assert mapbox.call_count == 1
    assert [r.id for r in routes] == ['0', '1', '2']
    first = routes[0]
    assert first.coords == A
    assert first.distances_m == [1000.0, 1000.0]
    assert first.durations_s == [600.0, 600.0]
    assert first.distance_m == 2000.0
    assert first.duration_s == 1200.0
    assert first.via == 'via I-35 and US 287'


@respx.mock
def test_request_asks_for_alternatives_and_segment_data():
    mapbox = mock_mapbox(ok(mapbox_route(A), mapbox_route(B), mapbox_route(C)))
    get_routes(ORIGIN, DESTINATION)

    request = mapbox.calls.last.request
    assert request.url.path.endswith('/-96.8,32.78;-104.99,39.74')
    params = request.url.params
    assert params['access_token'] == 'test-token'
    assert params['alternatives'] == 'true'
    assert params['overview'] == 'full'
    assert params['geometries'] == 'geojson'
    assert params['annotations'] == 'distance,duration'


@respx.mock
def test_via_points_fill_up_to_three_routes():
    mapbox = mock_mapbox(ok(mapbox_route(A)), via=[ok(mapbox_route(B)), ok(mapbox_route(C))])
    routes = get_routes(ORIGIN, DESTINATION)

    assert [r.coords for r in routes] == [A, B, C]
    assert mapbox.calls.last.request.url.params['waypoints'] == '0;2'


@respx.mock
def test_via_routes_that_repeat_or_detour_too_far_are_dropped():
    mock_mapbox(
        ok(mapbox_route(A)),
        via=[
            ok(mapbox_route(A)),
            ok(mapbox_route(B, seconds=900.0)),
            ok(mapbox_route(C)),
            ok(mapbox_route(D)),
        ],
    )
    assert [r.coords for r in get_routes(ORIGIN, DESTINATION)] == [A, C, D]


@respx.mock
def test_returns_fewer_routes_when_no_other_road_exists():
    mock_mapbox(ok(mapbox_route(A)), via=[no_route()] * 4)
    assert len(get_routes(ORIGIN, DESTINATION)) == 1


@respx.mock
def test_routes_are_cached():
    mapbox = mock_mapbox(ok(mapbox_route(A), mapbox_route(B), mapbox_route(C)))
    get_routes(ORIGIN, DESTINATION)
    get_routes(ORIGIN, DESTINATION)
    assert mapbox.call_count == 1


@respx.mock
def test_no_road_between_the_places():
    mock_mapbox(no_route())
    with pytest.raises(RoutingError, match='No road route'):
        get_routes(ORIGIN, DESTINATION)


@respx.mock
def test_rejected_token():
    mock_mapbox(httpx.Response(401, json={'message': 'Not Authorized - Invalid Token'}))
    with pytest.raises(RoutingError, match='rejected'):
        get_routes(ORIGIN, DESTINATION)


@respx.mock
def test_network_error():
    respx.get(url__startswith=MAPBOX_DIRECTIONS_URL).mock(side_effect=httpx.ConnectError('down'))
    with pytest.raises(RoutingError, match='reach'):
        get_routes(ORIGIN, DESTINATION)


@respx.mock
def test_missing_token_fails_without_calling_mapbox(settings):
    settings.MAPBOX_TOKEN = ''
    mapbox = mock_mapbox(ok(mapbox_route(A)))
    with pytest.raises(RoutingError, match='MAPBOX_TOKEN'):
        get_routes(ORIGIN, DESTINATION)
    assert mapbox.call_count == 0
