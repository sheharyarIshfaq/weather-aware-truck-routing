import time
from dataclasses import dataclass
from math import floor

import httpx
from django.core.cache import cache

OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
CELL_DEGREES = 0.25
BATCH_SIZE = 100
CACHE_SECONDS = 60 * 60
RETRY_DELAYS_S = (2, 5)
TIMEOUT_S = 20


class WeatherUnavailable(Exception):
    pass


@dataclass(frozen=True)
class Weather:
    wind: float
    gust: float
    rain: float
    snow: float


@dataclass(frozen=True)
class Forecast:
    start: int
    wind: list
    gust: list
    rain: list
    snow: list


def cell_of(lat, lon):
    return _snap(lat), _snap(lon)


def _snap(value):
    return round(round(value / CELL_DEGREES) * CELL_DEGREES, 2)


def forecasts(cells):
    cells = list(dict.fromkeys(cells))
    keys = {cell: f'weather:{cell[0]}:{cell[1]}' for cell in cells}
    cached = cache.get_many(keys.values())

    result = {cell: cached[key] for cell, key in keys.items() if key in cached}
    missing = [cell for cell in cells if cell not in result]
    for start in range(0, len(missing), BATCH_SIZE):
        batch = missing[start : start + BATCH_SIZE]
        fetched = dict(zip(batch, _fetch(batch), strict=True))
        cache.set_many({keys[cell]: forecast for cell, forecast in fetched.items()}, CACHE_SECONDS)
        result.update(fetched)
    return result


def weather_at(forecast, when):
    hour = floor((when.timestamp() - forecast.start) / 3600 + 0.5)
    if not 0 <= hour < len(forecast.wind):
        return None
    values = (forecast.wind[hour], forecast.gust[hour], forecast.rain[hour], forecast.snow[hour])
    if None in values:
        return None
    return Weather(*values)


def _fetch(batch):
    params = {
        'latitude': ','.join(str(lat) for lat, _ in batch),
        'longitude': ','.join(str(lon) for _, lon in batch),
        'hourly': 'wind_speed_10m,wind_gusts_10m,rain,showers,snowfall',
        'wind_speed_unit': 'mph',
        'precipitation_unit': 'inch',
        'timeformat': 'unixtime',
        'forecast_days': 16,
    }
    data = _get_json(params)
    places = data if isinstance(data, list) else [data]
    return [_forecast(place['hourly']) for place in places]


def _forecast(hourly):
    return Forecast(
        start=hourly['time'][0],
        wind=hourly['wind_speed_10m'],
        gust=hourly['wind_gusts_10m'],
        rain=[_add(rain, showers) for rain, showers in zip(hourly['rain'], hourly['showers'], strict=True)],
        snow=hourly['snowfall'],
    )


def _add(a, b):
    if a is None or b is None:
        return None
    return round(a + b, 3)


def _get_json(params):
    response = _get(params)
    for delay in RETRY_DELAYS_S:
        if response.status_code != 429:
            break
        time.sleep(delay)
        response = _get(params)

    if response.status_code == 429:
        raise WeatherUnavailable('The weather service is busy. Try again in a minute.')
    if response.is_error:
        raise WeatherUnavailable(f'The weather service returned an error ({response.status_code}).')
    return response.json()


def _get(params):
    try:
        return httpx.get(OPEN_METEO_URL, params=params, timeout=TIMEOUT_S)
    except httpx.HTTPError as error:
        raise WeatherUnavailable('Could not reach the weather service.') from error
