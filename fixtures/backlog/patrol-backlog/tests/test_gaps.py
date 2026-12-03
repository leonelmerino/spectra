from datetime import datetime, timedelta

from src.monitoring.gaps import detect_coverage_gaps


def test_detect_coverage_gaps_reports_stale_station():
    now = datetime(2026, 11, 1, 22, 0)
    gaps = detect_coverage_gaps({"Norreport": now - timedelta(minutes=50)}, now, timedelta(minutes=40))
    assert [g.station for g in gaps] == ["Norreport"]
