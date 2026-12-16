from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog


def log_action(
    db: Session,
    user_id: int | None,
    action: str,
    entity_name: str,
    record_id: int | None = None
):
    try:
        audit = AuditLog(
            user_id=user_id,
            action=action,
            entity_name=entity_name,
            record_id=record_id
        )

        db.add(audit)
        db.flush()

    except Exception:
        raise