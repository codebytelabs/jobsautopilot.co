"""Injected text generator. Live provider calls stay behind this port."""

from __future__ import annotations

from collections.abc import Callable

GeneratePort = Callable[[str], str]
