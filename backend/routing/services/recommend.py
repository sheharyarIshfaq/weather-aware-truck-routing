from dataclasses import dataclass
from itertools import pairwise

from .risk import Level


@dataclass(frozen=True)
class Summary:
    no_travel_mi: float
    severe_mi: float
    high_mi: float
    moderate_mi: float
    low_mi: float
    avg_risk: float


@dataclass(frozen=True)
class ScoredRoute:
    id: str
    duration_s: float
    summary: Summary


REASONS = (
    'Avoids No Travel weather.',
    'Fewest miles of severe weather.',
    'Fewest miles of high-risk weather.',
    'Lowest average risk.',
    'Same weather risk, shortest drive.',
)


def summarize(checkpoints):
    miles = dict.fromkeys(Level, 0.0)
    weighted = 0.0
    for (start_mi, level), (end_mi, _) in pairwise(checkpoints):
        length = end_mi - start_mi
        miles[level] += length
        weighted += level * length

    total = checkpoints[-1][0] - checkpoints[0][0]
    avg_risk = weighted / total if total else 0.0
    return Summary(
        no_travel_mi=round(miles[Level.NO_TRAVEL], 1),
        severe_mi=round(miles[Level.SEVERE], 1),
        high_mi=round(miles[Level.HIGH], 1),
        moderate_mi=round(miles[Level.MODERATE], 1),
        low_mi=round(miles[Level.LOW], 1),
        avg_risk=round(avg_risk, 2),
    )


def rank_key(route):
    s = route.summary
    return (s.no_travel_mi, s.severe_mi, s.high_mi, s.avg_risk, route.duration_s)


def rank(routes):
    return sorted(routes, key=rank_key)


def explain(ranked):
    if len(ranked) == 1:
        return 'The only route found.'
    best, runner_up = rank_key(ranked[0]), rank_key(ranked[1])
    for reason, ours, theirs in zip(REASONS, best, runner_up, strict=True):
        if ours < theirs:
            return reason
    return 'Same weather risk and drive time as the other routes.'


def warning(ranked):
    if ranked[0].summary.no_travel_mi > 0:
        return 'Every route has No Travel weather. Consider delaying departure.'
    return None
