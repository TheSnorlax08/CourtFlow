from app.database import SessionLocal
from app.models.user import User
from app.security import hash_password

db = SessionLocal()

try:
    user = db.query(User).filter(
        User.email == "admin@example.com"
    ).first()

    if not user:
        print("Test user not found")
    else:
        user.password_hash = hash_password("TestPassword123!")
        db.commit()
        print("Test password updated successfully")

finally:
    db.close()