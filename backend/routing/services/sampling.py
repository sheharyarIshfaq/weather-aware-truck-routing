from bisect import bisect_right
from dataclasses import dataclass
from datetime import datetime, timedelta
from itertools import accumulate
from math import ceil

METERS_PER_MILE = 1609.344


@dataclass(frozen=True)
class Checkpoint:
    mi: float
    lon: float
    lat: float
    eta: datetime


def checkpoints(coords, distances_m, durations_s, interval_mi, departure):
    along_m = list(accumulate(distances_m, initial=0.0))
    along_s = list(accumulate(durations_s, initial=0.0))
    total_m = along_m[-1]
    step_m = interval_mi * METERS_PER_MILE

    targets = [i * step_m for i in range(ceil(total_m / step_m))] + [total_m]
    return [_checkpoint_at(target, coords, along_m, along_s, departure) for target in targets]


def _checkpoint_at(target_m, coords, along_m, along_s, departure):
    i = min(max(bisect_right(along_m, target_m) - 1, 0), len(coords) - 2)
    length = along_m[i + 1] - along_m[i]
    f = (target_m - along_m[i]) / length if length else 1.0

    (lon_a, lat_a), (lon_b, lat_b) = coords[i], coords[i + 1]
    seconds = along_s[i] + (along_s[i + 1] - along_s[i]) * f
    return Checkpoint(
        mi=target_m / METERS_PER_MILE,
        lon=lon_a + (lon_b - lon_a) * f,
        lat=lat_a + (lat_b - lat_a) * f,
        eta=departure + timedelta(seconds=seconds),
    )
