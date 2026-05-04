# Fraud Watchlist

## Current Status

The system is working as an end-to-end MVP with:

- FastAPI backend
- Next.js frontend
- JWT login + role-based access (`admin`, `analyst`)
- Oracle-backed watchlist data (`FRAUD_WATCHLIST`)
- In-memory audit activity feed (CREATE/UPDATE/SEARCH)
- Dashboard metrics + activity feed
- Add/Search/List/Update flows integrated

## What Is Already Working

- Login: `POST /login`
- Watchlist APIs (protected):
  - `POST /watchlist` (admin)
  - `GET /watchlist` (admin, analyst)
  - `GET /watchlist/{value}` (admin, analyst)
  - `PUT /watchlist/{id}` (admin)
- Audit API:
  - `GET /audit-logs`

Response contract is consistent:

Success:

```json
{
  "success": true,
  "message": "",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": ""
}
```

## What You Still Need To Add For Full End-to-End Setup

### 1. Oracle Environment Variables

Set these before running backend:

- `ORACLE_USER`
- `ORACLE_PASSWORD`
- Either:
  - `ORACLE_DSN`
  - or `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE_NAME`
- Optional retry tuning:
  - `ORACLE_CONNECT_RETRIES` (default `3`)
  - `ORACLE_CONNECT_RETRY_DELAY_SEC` (default `1`)

### 2. Oracle Schema Confirmation

Ensure `FRAUD_WATCHLIST` has these columns:

- `ID`
- `ENTITY_TYPE`
- `VALUE`
- `RISK_LEVEL`
- `STATUS`
- `CREATED_AT`
- `SOURCE` (recommended for latest frontend field)

If `SOURCE` is missing, app still has fallback logic, but add it for full feature parity.

Confirmed constraint values currently in your Oracle DB:

- `CHK_RISK`: `RISK_LEVEL IN ('high', 'medium', 'low')`
- `CHK_SOURCE`: `SOURCE IN ('Internal', 'OFAC', 'Case Investigation', 'External')`
- `CHK_STATUS`: `STATUS IN ('active', 'under_review', 'cleared')`

Important:

- Keep these exact values/casing to match current backend behavior.
- `ID`, `ENTITY_TYPE`, and `"VALUE"` are already `NOT NULL` in your table.

### 3. Recommended DB Hardening (Production)

- Add unique/index strategy for active `VALUE`
- Add index on `VALUE` for faster search
- Prefer Oracle sequence for `ID` generation (instead of `MAX(ID)+1`)

### 4. Install Dependencies

Backend dependencies include:

- `fastapi`
- `pydantic`
- `oracledb`
- `python-jose`

## Run Steps

### Backend

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm run dev
```

Optional frontend env:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Demo Credentials

- `admin / admin123`
- `analyst / analyst123`

## Quick End-to-End Test

1. Open `http://localhost:3000/login`
2. Login as `admin`
3. Add a watchlist entity
4. Search the same value
5. Verify dashboard metrics and activity feed update
