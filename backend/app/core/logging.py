"""Structured logging configuration for MED-RESCUE."""

import logging
import sys

from app.core.config import settings


def setup_logging() -> None:
    """Configures root logger with standardized formatting and sanitization."""
    log_format = "%(asctime)s [%(levelname)s] [%(name)s] [correlation_id=%(correlation_id)s]: %(message)s"

    # Define standard log filter to guarantee correlation_id presence
    class CorrelationFilter(logging.Filter):
        def filter(self, record: logging.LogRecord) -> bool:
            if not hasattr(record, "correlation_id"):
                record.correlation_id = "-"  # type: ignore[attr-defined]
            return True

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(logging.Formatter(log_format))
    handler.addFilter(CorrelationFilter())

    root_logger = logging.getLogger()
    root_logger.setLevel(settings.LOG_LEVEL.upper())
    root_logger.handlers = [handler]
