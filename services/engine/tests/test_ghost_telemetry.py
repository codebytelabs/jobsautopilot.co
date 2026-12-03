from app.workers.ghost_telemetry import aggregate


def _row(user_id: str, *, opted_in: bool = True, responded: bool = False) -> dict:
    return {
        "user_id": user_id,
        "employer_key": "acme-greenhouse",
        "opted_in": opted_in,
        "responded": responded,
    }


def test_aggregate_refuses_below_k_anonymity_threshold() -> None:
    rows = [_row(f"user-{index}") for index in range(14)]
    assert aggregate(rows) is None


def test_aggregate_emits_at_fifteen_distinct_opted_in() -> None:
    rows = [_row(f"user-{index}", responded=index % 3 == 0) for index in range(15)]
    signal = aggregate(rows)
    assert signal is not None
    assert signal.distinct_opted_in_applicants == 15
    assert signal.employer_key == "acme-greenhouse"
    assert 0.0 <= signal.reply_rate <= 1.0


def test_non_opted_in_users_do_not_count_toward_distinct() -> None:
    rows = [_row(f"user-{index}", opted_in=False) for index in range(20)]
    assert aggregate(rows) is None