from typing import Optional
from sqlalchemy.orm import Session
from app.models.activity_log import ActivityLog
import logging

logger = logging.getLogger(__name__)

def log_activity(
    db: Session,
    action: str,
    description: str,
    user_id: Optional[int] = None,
    admin_id: Optional[int] = None,
    ip_address: Optional[str] = None
) -> Optional[ActivityLog]:
    """Helper to record system and user activity in activity_logs."""
    try:
        entry = ActivityLog(
            user_id=user_id,
            admin_id=admin_id,
            action=action.upper(),
            description=description,
            ip_address=ip_address
        )
        db.add(entry)
        db.commit()
        return entry
    except Exception as e:
        logger.warning(f"Could not persist activity log [{action}]: {e}")
        db.rollback()
        return None
