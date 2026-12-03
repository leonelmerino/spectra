"""Append-only event store for presence and patrol records."""
import hashlib


class EventStore:
    def __init__(self) -> None:
        self._events: list[tuple[str, str]] = []

    def append(self, event: str) -> str:
        """Appends an event; there is no update or delete."""
        prev = self._events[-1][1] if self._events else "0" * 64
        head = hashlib.sha256((prev + event).encode()).hexdigest()
        self._events.append((event, head))
        return head
