from datetime import UTC, datetime, timedelta

from routing.services.risk import Level, Risk
from routing.services.sampling import Checkpoint
from routing.services.stretches import stretches
from routing.services.weather import Weather

START = datetime(2026, 12, 7, 12, 0, tzinfo=UTC)


def row(mi, level=Level.LOW, cause=None, wind=5.0, rain=0.0, rule=None):
    stop = Checkpoint(mi=mi, lon=-100.0, lat=35.0, eta=START + timedelta(minutes=mi))
    return stop, Weather(wind=wind, gust=wind + 10, rain=rain, snow=0.0), Risk(level, cause, rule)


def spans(result):
    return [(s.start.mi, s.end.mi, s.level, s.cause) for s in result]


def test_neighbours_with_the_same_level_and_cause_are_grouped():
    rows = [
        row(0),
        row(25),
        row(50, Level.HIGH, 'wind', wind=40),
        row(75, Level.HIGH, 'wind', wind=42),
        row(100),
        row(110, Level.SEVERE, 'rain', rain=0.7),
    ]
    assert spans(stretches(rows)) == [
        (0, 50, Level.LOW, None),
        (50, 100, Level.HIGH, 'wind'),
        (100, 110, Level.LOW, None),
    ]


def test_same_level_with_a_different_cause_starts_a_new_stretch():
    rows = [row(0, Level.HIGH, 'wind', wind=40), row(25, Level.HIGH, 'rain', rain=0.3), row(50)]
    assert spans(stretches(rows)) == [(0, 25, Level.HIGH, 'wind'), (25, 50, Level.HIGH, 'rain')]


def test_peak_is_the_worst_checkpoint_in_the_stretch():
    rows = [
        row(0, Level.HIGH, 'wind', wind=36),
        row(25, Level.HIGH, 'wind', wind=44),
        row(50, Level.HIGH, 'wind', wind=39),
        row(75),
    ]
    peak_stop, peak_weather, _ = stretches(rows)[0].peak
    assert peak_stop.mi == 25
    assert peak_weather.wind == 44


def test_stretch_keeps_the_load_rule_of_its_peak():
    rule = 'Wind of 35–44 mph with more than 40,000 lb is Severe.'
    rows = [row(0, Level.SEVERE, 'wind', wind=40, rule=rule), row(25)]
    assert stretches(rows)[0].rule == rule


def test_a_single_checkpoint_has_no_stretches():
    assert stretches([row(0)]) == []
