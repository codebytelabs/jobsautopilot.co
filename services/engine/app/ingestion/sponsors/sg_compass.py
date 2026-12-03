"""Singapore COMPASS and Fair Consideration Framework guidance.

There is no public Employment Pass sponsor register. This module returns
educational metadata only. manual copy kit only.
"""

from __future__ import annotations


def compass_guidance() -> dict[str, object]:
    """Return COMPASS 40-point guidance and the FCF advertising note."""
    criteria: list[dict[str, object]] = [
        {"code": "C1", "name": "Salary", "max_points": 20},
        {"code": "C2", "name": "Qualification", "max_points": 20},
        {"code": "C3", "name": "Diversity", "max_points": 20},
        {"code": "C4", "name": "Support for local employment", "max_points": 20},
    ]
    return {
        "country_code": "SG",
        "registry_available": False,
        "framework": "COMPASS",
        "points_required": 40,
        "summary": "COMPASS is a 40-point framework.",
        "foundational_criteria": criteria,
        "fcf_note": (
            "Fair Consideration Framework: employers with at least 10 staff "
            "must advertise on MyCareersFuture for 14 days. A fixed monthly "
            "salary of at least SGD 22500 is exempt. manual copy kit only."
        ),
        "manual_copy_kit_only": True,
        "sponsors": [],
    }
