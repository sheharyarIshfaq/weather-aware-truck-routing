from datetime import timedelta

from .risk import classify
from .routing import get_routes
from .weather import cell_of, forecasts, weather_at

GRID_DEGREES = 0.5
HOURS = 49


def build_heatmap(origin, destination, departure, load_lb):
    points = corridor(get_routes(origin, destination))
    weather = forecasts([cell_of(lat, lon) for lon, lat in points])
    return {
        'points': [[lon, lat] for lon, lat in points],
        'levels': [_hourly_levels(weather[cell_of(lat, lon)], departure, load_lb) for lon, lat in points],
    }


def corridor(routes):
    touched = {(_snap(lon), _snap(lat)) for route in routes for lon, lat in route.coords}
    steps = (-GRID_DEGREES, 0, GRID_DEGREES)
    return sorted(
        {(_snap(lon + dx), _snap(lat + dy)) for lon, lat in touched for dx in steps for dy in steps}
    )


def _hourly_levels(forecast, departure, load_lb):
    levels = []
    for hour in range(HOURS):
        conditions = weather_at(forecast, departure + timedelta(hours=hour))
        if conditions is None:
            levels.append(None)
        else:
            levels.append(int(classify(conditions.wind, conditions.rain, conditions.snow, load_lb).level))
    return levels


def _snap(value):
    return round(round(value / GRID_DEGREES) * GRID_DEGREES, 2)
