import pytest

from routing.services.recommend import ScoredRoute, Summary, explain, rank, summarize, warning
from routing.services.risk import Level

LOW, MODERATE, HIGH, SEVERE, NO_TRAVEL = Level


def summary(no_travel=0, severe=0, high=0, moderate=0, low=0, avg=0.0):
    return Summary(no_travel, severe, high, moderate, low, avg)


def route(route_id, duration_s=3600, **miles):
    return ScoredRoute(route_id, duration_s, summary(**miles))


def test_each_checkpoint_owns_the_stretch_up_to_the_next():
    result = summarize([(0, LOW), (25, HIGH), (50, MODERATE), (60, LOW)])
    assert result == Summary(no_travel_mi=0, severe_mi=0, high_mi=25, moderate_mi=10, low_mi=25, avg_risk=1.0)


def test_destination_checkpoint_owns_no_miles():
    assert summarize([(0, LOW), (25, NO_TRAVEL)]).no_travel_mi == 0


def test_average_risk_is_weighted_by_distance():
    assert summarize([(0, SEVERE), (10, LOW), (100, LOW)]).avg_risk == pytest.approx(0.3)


def test_summary_is_rounded():
    result = summarize([(0, HIGH), (12.345, LOW), (36.9, LOW)])
    assert result.high_mi == 12.3
    assert result.avg_risk == 0.67


def test_zero_length_route_has_zero_risk():
    assert summarize([(0, SEVERE)]).avg_risk == 0


@pytest.mark.parametrize(
    'safer, riskier',
    [
        (route('a', no_travel=0, severe=50), route('b', no_travel=5)),
        (route('a', severe=0, high=100), route('b', severe=10)),
        (route('a', high=0, avg=2.0), route('b', high=10, avg=0.5)),
        (route('a', avg=0.25, duration_s=9000), route('b', avg=0.26, duration_s=3600)),
        (route('a', duration_s=3600), route('b', duration_s=3700)),
    ],
    ids=['no-travel-first', 'severe-before-high', 'high-before-average', 'average-before-time', 'time-last'],
)
def test_ranking_order(safer, riskier):
    assert rank([riskier, safer]) == [safer, riskier]


def test_ties_on_risk_fall_through_to_drive_time():
    slow = ScoredRoute('slow', 9000, summarize([(0, HIGH), (10.04, LOW), (100, LOW)]))
    fast = ScoredRoute('fast', 3600, summarize([(0, HIGH), (10.01, LOW), (100, LOW)]))
    assert rank([slow, fast])[0].id == 'fast'


@pytest.mark.parametrize(
    'best, other, expected',
    [
        (route('a'), route('b', no_travel=5), 'Avoids No Travel weather.'),
        (route('a'), route('b', severe=5), 'Fewest miles of severe weather.'),
        (route('a'), route('b', high=5), 'Fewest miles of high-risk weather.'),
        (route('a'), route('b', avg=0.5), 'Lowest average risk.'),
        (route('a', duration_s=3600), route('b', duration_s=7200), 'Same weather risk, shortest drive.'),
        (route('a'), route('b'), 'Same weather risk and drive time as the other routes.'),
    ],
)
def test_explain_names_the_deciding_factor(best, other, expected):
    assert explain([best, other]) == expected


def test_explain_single_route():
    assert explain([route('a')]) == 'The only route found.'


def test_warning_when_every_route_has_no_travel():
    ranked = rank([route('a', no_travel=5), route('b', no_travel=10)])
    assert warning(ranked) == 'Every route has No Travel weather. Consider delaying departure.'


def test_no_warning_when_a_safe_route_exists():
    assert warning(rank([route('a'), route('b', no_travel=10)])) is None
