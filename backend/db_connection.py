import os
import time
import logging

# Load environment variables from .env file
from dotenv import load_dotenv
load_dotenv()


logger = logging.getLogger("fraud_watchlist")

try:
    import oracledb
except Exception:  # pragma: no cover
    oracledb = None


DB_CONNECT_RETRIES = int(os.getenv("ORACLE_CONNECT_RETRIES", "3"))
DB_CONNECT_RETRY_DELAY_SEC = float(os.getenv("ORACLE_CONNECT_RETRY_DELAY_SEC", "1"))


def _build_dsn() -> str:
    dsn = os.getenv("ORACLE_DSN")
    if dsn:
        return dsn

    host = os.getenv("ORACLE_HOST")
    port = os.getenv("ORACLE_PORT", "1521")
    service_name = os.getenv("ORACLE_SERVICE_NAME")

    if host and service_name:
        return f"{host}:{port}/{service_name}"

    raise RuntimeError(
        "Oracle connection configuration missing. Set ORACLE_DSN or ORACLE_HOST/ORACLE_PORT/ORACLE_SERVICE_NAME"
    )


def get_connection():
    if oracledb is None:
        raise RuntimeError("oracledb package is not installed")

    user = os.getenv("ORACLE_USER")
    password = os.getenv("ORACLE_PASSWORD")
    if not user or not password:
        raise RuntimeError("ORACLE_USER and ORACLE_PASSWORD must be set")

    dsn = _build_dsn()
    last_error = None

    for attempt in range(1, DB_CONNECT_RETRIES + 1):
        try:
            return oracledb.connect(user=user, password=password, dsn=dsn)
        except Exception as exc:
            last_error = exc
            logger.warning("Oracle connection attempt %s/%s failed", attempt, DB_CONNECT_RETRIES)
            if attempt < DB_CONNECT_RETRIES:
                time.sleep(DB_CONNECT_RETRY_DELAY_SEC)

    raise RuntimeError(f"Unable to connect to Oracle after retries: {last_error}")
