from fastapi import HTTPException

from db_connection import get_connection
from models import AuditLogEntry, EntityType, RiskLevel, Source, Status, WatchlistEntry

ACTIONS = {"CREATE", "UPDATE", "SEARCH"}
audit_log_store: list[AuditLogEntry] = []
SOURCE_TO_DB = {
    Source.internal: "Internal",
    Source.ofac: "OFAC",
    Source.case_investigation: "Case Investigation",
    Source.external: "External",
}
SOURCE_FROM_DB = {
    "internal": Source.internal,
    "ofac": Source.ofac,
    "case investigation": Source.case_investigation,
    "case_investigation": Source.case_investigation,
    "external": Source.external,
}

SOURCE_CANDIDATES = {
    Source.internal: ["Internal", "INTERNAL", "internal"],
    Source.ofac: ["OFAC", "Ofac", "ofac"],
    Source.case_investigation: [
        "Case Investigation",
        "CASE_INVESTIGATION",
        "case_investigation",
        "CASE INVESTIGATION",
    ],
    Source.external: ["External", "EXTERNAL", "external"],
}


def _ensure_audit_table(cursor) -> None:
    create_sql = """
        CREATE TABLE FRAUD_WATCHLIST_AUDIT (
            ACTION_TYPE VARCHAR2(20) NOT NULL,
            ENTITY_VALUE VARCHAR2(255) NOT NULL,
            EVENT_TIMESTAMP TIMESTAMP NOT NULL
        )
    """
    try:
        cursor.execute(create_sql)
    except Exception as exc:
        # ORA-00955: name is already used by an existing object
        if "ORA-00955" not in str(exc):
            raise


def _row_to_entity(row) -> WatchlistEntry:
    if len(row) > 7:
        reason_value = row[3]
        source_value = row[4] if row[4] else "internal"
        risk_idx = 5
        status_idx = 6
        created_idx = 7
    elif len(row) > 6:
        reason_value = None
        source_value = row[3] if row[3] else "internal"
        risk_idx = 4
        status_idx = 5
        created_idx = 6
    else:
        reason_value = None
        source_value = "internal"
        risk_idx = 3
        status_idx = 4
        created_idx = 5

    normalized_source = SOURCE_FROM_DB.get(str(source_value).strip().lower(), Source.internal)
    return WatchlistEntry(
        id=int(row[0]),
        entity_type=EntityType(row[1]),
        value=row[2],
        reason=reason_value,
        source=normalized_source,
        risk_level=RiskLevel(row[risk_idx]),
        status=Status(row[status_idx]),
        created_at=row[created_idx],
    )


def _db_unavailable_error(exc: Exception) -> HTTPException:
    return HTTPException(status_code=503, detail="Database unavailable")


def get_all_entities() -> list[WatchlistEntry]:
    try:
        with get_connection() as connection:
            with connection.cursor() as cursor:
                try:
                    cursor.execute(
                        """
                        SELECT ID, ENTITY_TYPE, "VALUE", REASON, SOURCE, RISK_LEVEL, STATUS, CREATED_AT
                        FROM FRAUD_WATCHLIST
                        ORDER BY ID
                        """
                    )
                except Exception as exc:
                    if "ORA-00904" not in str(exc):
                        raise
                    cursor.execute(
                        """
                        SELECT ID, ENTITY_TYPE, "VALUE", RISK_LEVEL, STATUS, CREATED_AT
                        FROM FRAUD_WATCHLIST
                        ORDER BY ID
                        """
                    )
                rows = cursor.fetchall()
                return [_row_to_entity(row) for row in rows]
    except HTTPException:
        raise
    except Exception as exc:
        raise _db_unavailable_error(exc)


def find_entity(value: str) -> WatchlistEntry | None:
    try:
        with get_connection() as connection:
            with connection.cursor() as cursor:
                try:
                    cursor.execute(
                        """
                        SELECT ID, ENTITY_TYPE, "VALUE", REASON, SOURCE, RISK_LEVEL, STATUS, CREATED_AT
                        FROM FRAUD_WATCHLIST
                        WHERE "VALUE" = :value
                        FETCH FIRST 1 ROWS ONLY
                        """,
                        {"value": value},
                    )
                except Exception as exc:
                    if "ORA-00904" not in str(exc):
                        raise
                    cursor.execute(
                        """
                        SELECT ID, ENTITY_TYPE, "VALUE", RISK_LEVEL, STATUS, CREATED_AT
                        FROM FRAUD_WATCHLIST
                        WHERE "VALUE" = :value
                        FETCH FIRST 1 ROWS ONLY
                        """,
                        {"value": value},
                    )
                row = cursor.fetchone()
                return _row_to_entity(row) if row else None
    except HTTPException:
        raise
    except Exception as exc:
        raise _db_unavailable_error(exc)


def _exists_active_value(cursor, value: str) -> bool:
    query = """
        SELECT 1
        FROM FRAUD_WATCHLIST
        WHERE "VALUE" = :value AND STATUS = 'active'
        FETCH FIRST 1 ROWS ONLY
    """
    cursor.execute(query, {"value": value})
    return cursor.fetchone() is not None


def _get_next_id(cursor) -> int:
    query = "SELECT NVL(MAX(ID), 0) + 1 FROM FRAUD_WATCHLIST"
    cursor.execute(query)
    row = cursor.fetchone()
    return int(row[0])


def insert_entity(entity: WatchlistEntry) -> WatchlistEntry:
    try:
        # Enforce model-level validation/mapping before any SQL execution.
        entity = WatchlistEntry.model_validate(entity)
        with get_connection() as connection:
            with connection.cursor() as cursor:
                if _exists_active_value(cursor, entity.value):
                    raise HTTPException(status_code=409, detail="value already exists")

                next_id = _get_next_id(cursor)
                payload = entity.model_copy(update={"id": next_id})

                inserted = False
                last_exc: Exception | None = None

                for source_candidate in SOURCE_CANDIDATES.get(payload.source, ["Internal"]):
                    try:
                        cursor.execute(
                            """
                            INSERT INTO FRAUD_WATCHLIST (ID, ENTITY_TYPE, "VALUE", REASON, SOURCE, RISK_LEVEL, STATUS, CREATED_AT)
                            VALUES (:id, :entity_type, :value, :reason, :source, :risk_level, :status, :created_at)
                            """,
                            {
                                "id": payload.id,
                                "entity_type": payload.entity_type.value,
                                "value": payload.value,
                                "reason": payload.reason,
                                "source": source_candidate,
                                "risk_level": payload.risk_level.value,
                                "status": payload.status.value,
                                "created_at": payload.created_at,
                            },
                        )
                        inserted = True
                        break
                    except Exception as exc:
                        text = str(exc)
                        last_exc = exc
                        if "ORA-02290" in text and "CHK_SOURCE" in text:
                            continue
                        if "ORA-00904" in text:
                            break
                        raise

                if not inserted:
                    # Fallback for schemas without SOURCE column.
                    cursor.execute(
                        """
                        INSERT INTO FRAUD_WATCHLIST (ID, ENTITY_TYPE, "VALUE", RISK_LEVEL, STATUS, CREATED_AT)
                        VALUES (:id, :entity_type, :value, :risk_level, :status, :created_at)
                        """,
                        {
                            "id": payload.id,
                            "entity_type": payload.entity_type.value,
                            "value": payload.value,
                            "risk_level": payload.risk_level.value,
                            "status": payload.status.value,
                            "created_at": payload.created_at,
                        },
                    )
                connection.commit()
                return payload
    except HTTPException:
        raise
    except Exception as exc:
        raise _db_unavailable_error(exc)


def update_entity(entry_id: int, updated_entity: WatchlistEntry) -> WatchlistEntry | None:
    try:
        # Validate enum mapping and field correctness before SQL update.
        updated_entity = WatchlistEntry.model_validate(updated_entity)
        with get_connection() as connection:
            with connection.cursor() as cursor:
                updated = False
                for source_candidate in SOURCE_CANDIDATES.get(updated_entity.source, ["Internal"]):
                    try:
                        cursor.execute(
                            """
                            UPDATE FRAUD_WATCHLIST
                            SET ENTITY_TYPE = :entity_type,
                                "VALUE" = :value,
                                REASON = :reason,
                                SOURCE = :source,
                                RISK_LEVEL = :risk_level,
                                STATUS = :status,
                                CREATED_AT = :created_at
                            WHERE ID = :id
                            """,
                            {
                                "id": entry_id,
                                "entity_type": updated_entity.entity_type.value,
                                "value": updated_entity.value,
                                "reason": updated_entity.reason,
                                "source": source_candidate,
                                "risk_level": updated_entity.risk_level.value,
                                "status": updated_entity.status.value,
                                "created_at": updated_entity.created_at,
                            },
                        )
                        updated = True
                        break
                    except Exception as exc:
                        text = str(exc)
                        if "ORA-02290" in text and "CHK_SOURCE" in text:
                            continue
                        if "ORA-00904" in text:
                            break
                        raise

                if not updated:
                    cursor.execute(
                        """
                        UPDATE FRAUD_WATCHLIST
                        SET ENTITY_TYPE = :entity_type,
                            "VALUE" = :value,
                            RISK_LEVEL = :risk_level,
                            STATUS = :status,
                            CREATED_AT = :created_at
                        WHERE ID = :id
                        """,
                        {
                            "id": entry_id,
                            "entity_type": updated_entity.entity_type.value,
                            "value": updated_entity.value,
                            "risk_level": updated_entity.risk_level.value,
                            "status": updated_entity.status.value,
                            "created_at": updated_entity.created_at,
                        },
                    )
                if cursor.rowcount == 0:
                    return None
                connection.commit()
                return updated_entity
    except Exception as exc:
        raise _db_unavailable_error(exc)


def insert_audit_log(log_entry: AuditLogEntry) -> AuditLogEntry:
    if log_entry.action_type.value not in ACTIONS:
        raise HTTPException(status_code=400, detail="invalid audit action")
    audit_log_store.insert(0, log_entry)
    if len(audit_log_store) > 200:
        audit_log_store.pop()
    return log_entry


def get_all_audit_logs() -> list[AuditLogEntry]:
    return audit_log_store
