import pytest

from routing.services.risk import Level, classify

LOW, MODERATE, HIGH, SEVERE, NO_TRAVEL = Level


@pytest.mark.parametrize(
    'wind, expected',
    [
        (0, LOW),
        (24.9, LOW),
        (25, MODERATE),
        (34.9, MODERATE),
        (35, HIGH),
        (44.9, HIGH),
        (45, SEVERE),
        (54.9, SEVERE),
        (55, NO_TRAVEL),
        (80, NO_TRAVEL),
    ],
)
def test_wind_bands(wind, expected):
    assert classify(wind=wind, rain=0, snow=0, load_lb=0).level == expected


@pytest.mark.parametrize(
    'rain, expected',
    [
        (0, LOW),
        (0.09, LOW),
        (0.10, MODERATE),
        (0.24, MODERATE),
        (0.25, HIGH),
        (0.49, HIGH),
        (0.50, SEVERE),
        (0.99, SEVERE),
        (1.00, SEVERE),
        (1.01, NO_TRAVEL),
    ],
)
def test_rain_bands(rain, expected):
    assert classify(wind=0, rain=rain, snow=0, load_lb=0).level == expected


@pytest.mark.parametrize(
    'snow, expected',
    [
        (0, LOW),
        (0.49, LOW),
        (0.5, MODERATE),
        (0.99, MODERATE),
        (1.0, HIGH),
        (1.99, HIGH),
        (2.0, SEVERE),
        (2.99, SEVERE),
        (3.0, SEVERE),
        (3.01, NO_TRAVEL),
    ],
)
def test_snow_bands(snow, expected):
    assert classify(wind=0, rain=0, snow=snow, load_lb=0).level == expected


@pytest.mark.parametrize(
    'wind, load_lb, expected',
    [
        (55, 0, NO_TRAVEL),
        (45, 30_000, SEVERE),
        (45, 30_001, NO_TRAVEL),
        (54.9, 30_001, NO_TRAVEL),
        (35, 40_000, HIGH),
        (35, 40_001, SEVERE),
        (44.9, 80_000, SEVERE),
        (34.9, 80_000, MODERATE),
        (45, 40_001, NO_TRAVEL),
    ],
)
def test_load_rules(wind, load_lb, expected):
    assert classify(wind=wind, rain=0, snow=0, load_lb=load_lb).level == expected


def test_load_rule_never_lowers_the_level():
    assert classify(wind=35, rain=0, snow=3.5, load_lb=40_001).level == NO_TRAVEL
    assert classify(wind=35, rain=0.6, snow=0, load_lb=40_001).level == SEVERE


def test_worst_condition_wins_and_is_the_cause():
    risk = classify(wind=25, rain=0.3, snow=0, load_lb=0)
    assert risk.level == HIGH
    assert risk.cause == 'rain'


def test_clear_weather_has_no_cause_or_rule():
    risk = classify(wind=10, rain=0, snow=0, load_lb=80_000)
    assert risk.level == LOW
    assert risk.cause is None
    assert risk.rule is None


def test_load_rule_is_reported_when_it_raises_the_level():
    risk = classify(wind=40, rain=0, snow=0, load_lb=45_000)
    assert risk.level == SEVERE
    assert risk.cause == 'wind'
    assert risk.rule is not None


def test_no_rule_when_load_is_under_the_limit():
    assert classify(wind=40, rain=0, snow=0, load_lb=38_000).rule is None


def test_levels_score_zero_to_four():
    assert [level.value for level in Level] == [0, 1, 2, 3, 4]
