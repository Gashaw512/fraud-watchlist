from datetime import datetime
from enum import Enum

from pydantic import BaseModel, field_validator


class EntityType(str, Enum):
    account = "account"
    phone = "phone"


class RiskLevel(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class Source(str, Enum):
    internal = "internal"
    ofac = "ofac"
    case_investigation = "case_investigation"
    external = "external"


class Status(str, Enum):
    active = "active"
    under_review = "under_review"
    cleared = "cleared"


class WatchlistEntry(BaseModel):
    id: int
    entity_type: EntityType
    value: str
    reason: str | None = None
    source: Source
    risk_level: RiskLevel
    status: Status
    created_at: datetime


class WatchlistCreate(BaseModel):
    entity_type: EntityType
    value: str
    reason: str | None = None
    case_id: str | None = None
    source: Source = Source.internal
    risk_level: RiskLevel
    status: Status = Status.active

    @field_validator("value")
    @classmethod
    def validate_value(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("value must not be empty")
        return normalized


class WatchlistStatusUpdate(BaseModel):
    status: Status


class AuditAction(str, Enum):
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    SEARCH = "SEARCH"


class AuditLogEntry(BaseModel):
    action_type: AuditAction
    entity_value: str
    timestamp: datetime


class LoginRequest(BaseModel):
    username: str
    password: str
