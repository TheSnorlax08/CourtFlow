from fastapi import FastAPI
from sqlalchemy import text
from app.database import engine
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.user import User
from app.models import *
from app.database import Base
from sqlalchemy import inspect
from app.database import engine, Base
import app.models

from app.routers.auth import router as auth_router
from app.routers.users import router as users_router
from app.routers.cases import router as cases_router
from app.routers.parties import router as parties_router
from app.routers.lawyers import router as lawyers_router
from app.routers.judges import router as judges_router
from app.routers.hearings import router as hearings_router
from app.routers.case_parties import router as case_parties_router
from app.routers.case_lawyers import router as case_lawyers_router
from app.routers.case_assignments import router as case_assignments_router
from app.routers.case_status import router as case_status_router

from app.routers.documents import router as documents_router
from app.routers.court_orders import router as court_orders_router
from app.routers.case_registration import router as case_registration_router
from fastapi.middleware.cors import CORSMiddleware
from app.routers import master_data
from app.routers.reports import router as reports_router






app = FastAPI(
    title = "Smart Court Case Management System",
    description = "Court case management system API",
    version = "1.0.0"
)
app.include_router(auth_router)
app.include_router(cases_router)
app.include_router(users_router)

app.include_router(parties_router)
app.include_router(lawyers_router)

app.include_router(judges_router)
app.include_router(hearings_router)
app.include_router(case_parties_router)
app.include_router(case_lawyers_router)

app.include_router(case_assignments_router)
app.include_router(case_status_router)
app.include_router(documents_router)
app.include_router(court_orders_router)
app.include_router(case_registration_router)
app.include_router(master_data.router)
app.include_router(reports_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message":"Smart Court Case Management System API is running"
    }
@app.get("/test-db")
def test_database():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT DATABASE()"))
            database_name = result.scalar()
        return {
            "status":"success",
            "database":database_name,
            "message":"MYSQL connected successfully"
        }
    except Exception as e:
        return{
            "status":"error",
            "message":str(e)
        }
@app.get("/test-users")
def test_users():
    db: Session = SessionLocal()

    try:
        users = db.query(User).all()

        return {
            "status": "success",
            "total_users": len(users),
            "users": [
                {
                    "user_id": user.user_id,
                    "full_name": user.full_name,
                    "email": user.email,
                    "role": user.role
                }
                for user in users
            ]
        }

    finally:
        db.close()

@app.get("/test-models")
def test_models():
    return {
        "status": "success",
        "registered_models": list(Base.metadata.tables.keys()),
        "total_models": len(Base.metadata.tables)
    }
@app.get("/validate-schema")
def validate_schema():

    inspector = inspect(engine)

    results = {}

    for table_name, model in Base.metadata.tables.items():

        if not inspector.has_table(table_name):
            results[table_name] = {
                "status": "TABLE NOT FOUND"
            }
            continue

        database_columns = {
            column["name"]
            for column in inspector.get_columns(table_name)
        }

        model_columns = {
            column.name
            for column in model.columns
        }

        missing_in_database = model_columns - database_columns
        missing_in_model = database_columns - model_columns

        results[table_name] = {
            "status": (
                "MATCH"
                if not missing_in_database and not missing_in_model
                else "MISMATCH"
            ),
            "missing_in_database": list(missing_in_database),
            "missing_in_model": list(missing_in_model)
        }

    return {
        "total_models": len(Base.metadata.tables),
        "results": results
    }
@app.get("/validate-foreign-keys")
def validate_foreign_keys():

    inspector = inspect(engine)
    results = {}

    for table_name in Base.metadata.tables:

        database_fks = inspector.get_foreign_keys(table_name)

        model_fks = [
            fk for fk in Base.metadata.tables[table_name].foreign_keys
        ]

        results[table_name] = {
            "database_foreign_keys": len(database_fks),
            "model_foreign_keys": len(model_fks),
            "status": (
                "MATCH"
                if len(database_fks) == len(model_fks)
                else "MISMATCH"
            )
        }

    return results
