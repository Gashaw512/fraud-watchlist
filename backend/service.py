from datetime import datetime, timezone
from typing import Optional
import logging

from fastapi import HTTPException

from models import (
    AuditAction,
    AuditLogEntry,
    EntityType,
    RiskLevel,
    Source,
    Status,
    WatchlistCreate,
    WatchlistEntry,
    WatchlistStatusUpdate,
)
from repository import (
    get_all_audit_logs,
    get_all_entities,
    find_entity,
    insert_audit_log,
    insert_entity,
    update_entity,
)

logger = logging.getLogger("fraud_watchlist")


def _log_audit(action: AuditAction, entity_value: str) -> None:
    insert_audit_log(
        AuditLogEntry(
            action_type=action,
            entity_value=entity_value,
            timestamp=datetime.now(timezone.utc),
        )
    )


def seed_demo_data() -> None:
    watchlist_store = get_all_entities()
    if watchlist_store:
        return

    samples = [
        WatchlistEntry(
            id=0,
            entity_type=EntityType.phone,
            value="+251911223344",  # John Smith (phone fraud demo)
            reason="Known mule account pattern linked to repeated phishing attempts",
            source=Source.internal,
            risk_level=RiskLevel.high,
            status=Status.active,
            created_at=datetime.now(timezone.utc),
        ),
        WatchlistEntry(
            id=0,
            entity_type=EntityType.account,
            value="ABC-ACC-998877",  # ABC Company (account fraud demo)
            reason="Listed during cross-border transfer anomaly review",
            source=Source.case_investigation,
            risk_level=RiskLevel.medium,
            status=Status.active,
            created_at=datetime.now(timezone.utc),
        ),
    ]

    for sample in samples:
        try:
            insert_entity(sample)
        except HTTPException as exc:
            if exc.status_code != 409:
                raise
    logger.info("Demo seed data loaded successfully")


def add_watchlist_entity(payload: WatchlistCreate) -> WatchlistEntry:
    reason_text = payload.reason
    if payload.case_id:
        case_tag = f"[Case ID: {payload.case_id}]"
        reason_text = f"{case_tag} {payload.reason}".strip() if payload.reason else case_tag

    entry = WatchlistEntry(
        id=0,
        entity_type=payload.entity_type,
        value=payload.value,
        reason=reason_text,
        source=payload.source,
        risk_level=payload.risk_level,
        status=payload.status,
        created_at=datetime.now(timezone.utc),
    )

    inserted = insert_entity(entry)
    _log_audit(AuditAction.CREATE, inserted.value)
    logger.info("Entity added successfully: id=%s value=%s", inserted.id, inserted.value)
    return inserted


def list_watchlist_entities() -> list[WatchlistEntry]:
    return get_all_entities()


def check_watchlist_value(value: str) -> dict[str, Optional[WatchlistEntry] | bool]:
    logger.info("Fraud check executed for value=%s", value)
    _log_audit(AuditAction.SEARCH, value)
    found = find_entity(value)
    if found:
        return {"exists": True, "entry": found}
    return {"exists": False, "entry": None}


def update_watchlist_status(entry_id: int, payload: WatchlistStatusUpdate) -> WatchlistEntry:
    for item in get_all_entities():
        if item.id == entry_id:
            updated = item.model_copy(update={"status": payload.status})
            persisted = update_entity(entry_id, updated)
            if persisted is None:
                break
            _log_audit(AuditAction.UPDATE, persisted.value)
            logger.info("Entity updated successfully: id=%s status=%s", persisted.id, persisted.status)
            return persisted

    raise HTTPException(status_code=404, detail="entry not found")


def list_audit_logs() -> list[AuditLogEntry]:
    return get_all_audit_logs()
