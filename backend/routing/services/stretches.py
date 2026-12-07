from dataclasses import dataclass
from itertools import pairwise

from .risk import Level
from .sampling import Checkpoint


@dataclass
class Stretch:
    level: Level
    cause: str | None
    start: Checkpoint
    end: Checkpoint
    peak: tuple

    @property
    def rule(self):
        return self.peak[2].rule


def stretches(rows):
    result = []
    for current, following in pairwise(rows):
        stop, _, risk = current
        last = result[-1] if result else None
        if last and (last.level, last.cause) == (risk.level, risk.cause):
            last.end = following[0]
            last.peak = max(last.peak, current, key=_severity)
        else:
            result.append(Stretch(risk.level, risk.cause, stop, following[0], current))
    return result


def _severity(row):
    _, conditions, risk = row
    return risk.level, getattr(conditions, risk.cause or 'wind')
