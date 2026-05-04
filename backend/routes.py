from fastapi import APIRouter, Depends, HTTPException

from auth import authenticate_user, create_access_token, require_roles
from models import LoginRequest, WatchlistCreate, WatchlistStatusUpdate
from service import (
    add_watchlist_entity,
    check_watchlist_value,
    list_audit_logs,
    list_watchlist_entities,
    update_watchlist_status,
)

router = APIRouter()


def response(success: bool, message: str, data):
    return {"success": success, "message": message, "data": data}


@router.get("/health")
def health():
    return response(True, "Service is healthy", {"status": "ok"})


@router.post("/login")
def login(payload: LoginRequest):
    user = authenticate_user(payload.username, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = create_access_token(subject=user["username"], role=user["role"])
    return response(
        True,
        "Login successful",
        {"access_token": token, "token_type": "bearer", "role": user["role"]},
    )


@router.post("/watchlist")
def create_entity(payload: WatchlistCreate, _: dict = Depends(require_roles("admin"))):
    entry = add_watchlist_entity(payload)
    return response(True, "Entity added successfully", entry.model_dump())


@router.get("/watchlist")
def get_watchlist(_: dict = Depends(require_roles("admin", "analyst"))):
    entities = list_watchlist_entities()
    return response(True, "Entities fetched successfully", [item.model_dump() for item in entities])


@router.get("/watchlist/{value}")
def find_watchlist_value(value: str, _: dict = Depends(require_roles("admin", "analyst"))):
    result = check_watchlist_value(value)
    if result["exists"]:
        return response(True, "Entity found in watchlist", {
            "exists": True,
            "entry": result["entry"].model_dump() if result["entry"] else None,
        })
    return response(True, "No match found", {"exists": False, "entry": None})


@router.put("/watchlist/{entry_id}")
def update_entity_status(entry_id: int, payload: WatchlistStatusUpdate, _: dict = Depends(require_roles("admin"))):
    updated = update_watchlist_status(entry_id, payload)
    return response(True, "Entity updated successfully", updated.model_dump())


@router.get("/audit-logs")
def get_audit_logs():
    logs = list_audit_logs()
    return response(True, "Audit logs fetched successfully", [log.model_dump() for log in logs])
