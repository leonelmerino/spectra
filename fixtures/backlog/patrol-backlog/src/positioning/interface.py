"""Positioning interface contract: observations from beacons."""
from dataclasses import dataclass
from datetime import datetime


@dataclass
class PositioningObservation:
    steward_id: str
    beacon_id: str
    observed_at: datetime


def ingest_observation(raw: dict) -> PositioningObservation:
    """Validates a raw positioning observation against the interface contract."""
    return PositioningObservation(raw["steward_id"], raw["beacon_id"], datetime.fromisoformat(raw["observed_at"]))
