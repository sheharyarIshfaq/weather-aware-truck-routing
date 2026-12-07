from datetime import UTC, datetime, timedelta

import pytest

from routing.services.sampling import METERS_PER_MILE, checkpoints

DEPARTURE = datetime(2026, 12, 7, 12, 0, tzinfo=UTC)

# Two 30-mile segments driven at 60 mph: 30 minutes each.
COORDS = [(0.0, 0.0), (1.0, 0.0), (2.0, 0.0)]
DISTANCES_M = [30 * METERS_PER_MILE, 30 * METERS_PER_MILE]
DURATIONS_S = [1800.0, 1800.0]


def sample(interval_mi):
    return checkpoints(COORDS, DISTANCES_M, DURATIONS_S, interval_mi, DEPARTURE)


def test_checkpoints_every_interval_plus_the_destination():
    assert [round(c.mi, 6) for c in sample(25)] == [0, 25, 50, 60]
    assert [round(c.mi, 6) for c in sample(10)] == [0, 10, 20, 30, 40, 50, 60]
    assert [round(c.mi, 6) for c in sample(50)] == [0, 50, 60]


def test_destination_is_not_repeated_on_an_exact_multiple():
    assert [round(c.mi, 6) for c in sample(30)] == [0, 30, 60]


def test_first_checkpoint_is_the_origin_at_departure():
    first = sample(25)[0]
    assert (first.lon, first.lat) == (0.0, 0.0)
    assert first.eta == DEPARTURE


def test_last_checkpoint_is_the_destination_at_arrival():
    last = sample(25)[-1]
    assert (last.lon, last.lat) == (2.0, 0.0)
    assert last.eta == DEPARTURE + timedelta(hours=1)


def test_position_and_eta_are_interpolated_inside_a_segment():
    at_25, at_50 = sample(25)[1:3]
    assert at_25.lon == pytest.approx(25 / 30)
    assert at_25.eta == DEPARTURE + timedelta(minutes=25)
    assert at_50.lon == pytest.approx(1 + 20 / 30)
    assert at_50.eta == DEPARTURE + timedelta(minutes=50)


def test_zero_length_segments_are_skipped_safely():
    result = checkpoints(
        [(0.0, 0.0), (0.0, 0.0), (1.0, 0.0)], [0.0, 30 * METERS_PER_MILE], [0.0, 1800.0], 25, DEPARTURE
    )
    assert [round(c.mi, 6) for c in result] == [0, 25, 30]
