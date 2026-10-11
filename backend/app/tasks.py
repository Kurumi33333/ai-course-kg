from app.core.database import SessionLocal
from app.services.extraction_service import process_extraction_task


def run_extraction_task(task_id: int) -> None:
    with SessionLocal() as db:
        process_extraction_task(db, task_id)
