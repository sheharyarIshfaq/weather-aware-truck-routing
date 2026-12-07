from bisect import bisect_right
from dataclasses import dataclass
from enum import IntEnum


class Level(IntEnum):
    LOW = 0
    MODERATE = 1
    HIGH = 2
    SEVERE = 3
    NO_TRAVEL = 4


WIND_STARTS_MPH = (25, 35, 45)
WIND_NO_TRAVEL_FROM_MPH = 55

RAIN_STARTS_IN_HR = (0.10, 0.25, 0.50)
RAIN_NO_TRAVEL_ABOVE_IN_HR = 1.00

SNOW_STARTS_IN_HR = (0.5, 1.0, 2.0)
SNOW_NO_TRAVEL_ABOVE_IN_HR = 3.0

HEAVY_LOAD_NO_TRAVEL_LB = 30_000
HEAVY_LOAD_SEVERE_LB = 40_000


@dataclass(frozen=True)
class Risk:
    level: Level
    cause: str | None
    rule: str | None


def wind_level(mph):
    if mph >= WIND_NO_TRAVEL_FROM_MPH:
        return Level.NO_TRAVEL
    return Level(bisect_right(WIND_STARTS_MPH, mph))


def rain_level(in_hr):
    if in_hr > RAIN_NO_TRAVEL_ABOVE_IN_HR:
        return Level.NO_TRAVEL
    return Level(bisect_right(RAIN_STARTS_IN_HR, in_hr))


def snow_level(in_hr):
    if in_hr > SNOW_NO_TRAVEL_ABOVE_IN_HR:
        return Level.NO_TRAVEL
    return Level(bisect_right(SNOW_STARTS_IN_HR, in_hr))


def load_rule(wind_mph, load_lb):
    if 45 <= wind_mph < 55 and load_lb > HEAVY_LOAD_NO_TRAVEL_LB:
        return Level.NO_TRAVEL, 'Wind of 45–54 mph with more than 30,000 lb is No Travel.'
    if 35 <= wind_mph < 45 and load_lb > HEAVY_LOAD_SEVERE_LB:
        return Level.SEVERE, 'Wind of 35–44 mph with more than 40,000 lb is Severe.'
    return Level.LOW, None


def classify(wind, rain, snow, load_lb):
    by_cause = {
        'wind': wind_level(wind),
        'snow': snow_level(snow),
        'rain': rain_level(rain),
    }
    cause = max(by_cause, key=by_cause.get)
    level = by_cause[cause]

    load_level, rule = load_rule(wind, load_lb)
    if load_level > level:
        return Risk(load_level, 'wind', rule)

    if level == Level.LOW:
        return Risk(Level.LOW, None, None)
    return Risk(level, cause, None)
