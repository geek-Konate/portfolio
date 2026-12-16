"""Public portfolio endpoints and authenticated administration mutations.

Existing /api paths are retained so the current frontend keeps working.
"""
from __future__ import annotations

import asyncio
import html
import os
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db
from app.models import Project as ProjectModel, Skill
from app.security import require_admin, require_admin_write
from app.storage import delete_files_by_urls, upload_files_to_local

router = APIRouter()


@router.get("/projects", response_model=List[schemas.Project])
def read_projects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    if skip < 0 or not 1 <= limit <= 100:
        raise HTTPException(422, "Pagination invalide")
    return crud.get_projects(db, skip=skip, limit=limit)


@router.get("/projects/{project_id}", response_model=schemas.Project)
def read_project(project_id: int, db: Session = Depends(get_db)):
    project = crud.get_project(db, project_id)
    if project is None or not project.published:
        raise HTTPException(404, "Projet introuvable")
    return project


@router.get("/admin/projects", response_model=List[schemas.Project], dependencies=[Depends(require_admin)])
def admin_projects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    if skip < 0 or not 1 <= limit <= 100:
        raise HTTPException(422, "Pagination invalide")
    return (db.query(ProjectModel).order_by(ProjectModel.id.desc()).offset(skip).limit(limit).all())


@router.get("/admin/projects/{project_id}", response_model=schemas.Project, dependencies=[Depends(require_admin)])
def admin_project(project_id: int, db: Session = Depends(get_db)):
    project = crud.get_project(db, project_id)
    if project is None:
        raise HTTPException(404, "Projet introuvable")
    return project


@router.post("/projects", response_model=schemas.Project, status_code=201, dependencies=[Depends(require_admin_write)])
def create_project(project: schemas.ProjectCreate, db: Session = Depends(get_db)):
    return crud.create_project(db=db, project=project)


@router.put("/projects/{project_id}", response_model=schemas.Project, dependencies=[Depends(require_admin_write)])
def update_project(project_id: int, project: schemas.ProjectUpdate, db: Session = Depends(get_db)):
    if crud.get_project(db, project_id) is None:
        raise HTTPException(404, "Projet introuvable")
    return crud.update_project(db=db, project_id=project_id, project_update=project)


@router.patch("/projects/{project_id}/screenshots", dependencies=[Depends(require_admin_write)])
async def update_project_screenshots(
    project_id: int,
    new_files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    project = crud.get_project(db, project_id)
    if project is None:
        raise HTTPException(404, "Projet introuvable")
    new_urls = await upload_files_to_local(new_files)
    try:
        project.screenshots = list(project.screenshots or []) + new_urls
        db.commit()
        db.refresh(project)
    except Exception:
        db.rollback()
        delete_files_by_urls(new_urls)
        raise
    return {"message": "Images ajoutées", "new_urls": new_urls, "total_screenshots": len(project.screenshots)}


@router.delete("/projects/{project_id}", dependencies=[Depends(require_admin_write)])
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = crud.get_project(db, project_id)
    if project is None:
        raise HTTPException(404, "Projet introuvable")
    screenshots = list(project.screenshots or [])
    crud.delete_project(db, project_id)
    delete_files_by_urls(screenshots)
    return {"message": "Projet supprimé", "deleted_id": project_id}


@router.post("/upload/screenshots", dependencies=[Depends(require_admin_write)])
async def upload_screenshots(files: List[UploadFile] = File(...)):
    return {"urls": await upload_files_to_local(files)}


@router.get("/skills")
def get_skills(db: Session = Depends(get_db)):
    return db.query(Skill).order_by(Skill.display_order).all()


@router.post("/contact")
async def submit_contact_form(contact: schemas.ContactForm):
    if not contact.agree_terms:
        raise HTTPException(422, "Le consentement est requis")

    api_key = os.getenv("RESEND_API_KEY")
    from_email = os.getenv("RESEND_FROM_EMAIL")
    to_email = os.getenv("EMAIL_TO")
    if not (api_key and from_email and to_email):
        raise HTTPException(503, "Le formulaire de contact est temporairement indisponible")

    full_name = f"{contact.first_name} {contact.last_name}"
    safe = lambda value: html.escape(str(value or ""), quote=True)
    payload = {
        "from": from_email,
        "to": [to_email],
        "reply_to": contact.email,
        "subject": "Nouveau message reçu depuis le portfolio",
        "html": (
            '<div style="font-family:Arial,sans-serif">'
            '<h2>Nouveau message de contact</h2>'
            f'<p><strong>Nom :</strong> {safe(full_name)}</p>'
            f'<p><strong>Email :</strong> {safe(contact.email)}</p>'
            f'<p><strong>Téléphone :</strong> {safe(contact.phone)}</p>'
            f'<p><strong>Sujet :</strong> {safe(contact.topic)}</p>'
            f'<p style="white-space:pre-wrap">{safe(contact.message)}</p>'
            '</div>'
        ),
        "text": (
            f"Nom : {full_name}\nEmail : {contact.email}\n"
            f"Téléphone : {contact.phone or 'Non renseigné'}\nSujet : {contact.topic}\n\n"
            f"{contact.message}"
        ),
    }

    try:
        import resend  # Only required for the configured contact feature.

        resend.api_key = api_key
        await asyncio.wait_for(asyncio.to_thread(resend.Emails.send, payload), timeout=10)
        return {"success": True, "message": "Votre message a bien été envoyé"}
    except Exception:
        # Never leak Resend credentials, provider payloads or PII to the client.
        raise HTTPException(502, "Impossible d'envoyer le message pour le moment") from None


@router.get("/mobile-test")
def mobile_test():
    return {"mobile": True, "api_version": "1.0", "timestamp": datetime.now(timezone.utc).isoformat()}
