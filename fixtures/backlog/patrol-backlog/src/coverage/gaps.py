"""Coverage gap detection during the shift."""
from dataclasses import dataclass
from datetime import datetime, timedelta


@dataclass
class CoverageGap:
    station: str
    since: datetime


def detect_coverage_gaps(last_patrol: dict[str, datetime], now: datetime, tolerated: timedelta) -> list[CoverageGap]:
    """Stations whose last patrol is older than the tolerated gap."""
    return [CoverageGap(station, seen) for station, seen in last_patrol.items() if now - seen > tolerated]


def at_risk_count(gaps: list[CoverageGap]) -> int:
    return len(gaps)
