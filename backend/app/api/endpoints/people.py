import os
import uuid
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form, status
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models import KnownPerson, Patient
from app.schemas.schemas import KnownPersonResponse, KnownPersonUpdate
from app.ai.face.service import face_recognition_service
from app.core.config import settings

router = APIRouter(prefix="/patients/{patient_id}/people", tags=["people"])

@router.post("/", response_model=KnownPersonResponse, status_code=status.HTTP_201_CREATED)
async def create_known_person(
    patient_id: int,
    name: str = Form(...),
    relationship: str = Form(...),
    photo: UploadFile = File(None),
    db: Session = Depends(get_db)
):
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    db_person = KnownPerson(
        patient_id=patient_id,
        name=name,
        relationship=relationship
    )
    db.add(db_person)
    db.commit()
    db.refresh(db_person)

    # Process photo if uploaded
    if photo:
        try:
            # Read image bytes
            photo_bytes = await photo.read()
            
            # Extract embedding
            embedding = face_recognition_service.get_face_embedding_from_image(photo_bytes)
            
            # Save photo to local disk
            os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
            photo_ext = os.path.splitext(photo.filename)[1] or ".jpg"
            photo_filename = f"person_{db_person.id}_{uuid.uuid4().hex}{photo_ext}"
            photo_path = os.path.join(settings.UPLOAD_DIR, photo_filename)
            
            with open(photo_path, "wb") as f:
                f.write(photo_bytes)
                
            db_person.photo_path = photo_path

            if embedding:
                # Save embedding as .npy
                embed_dir = os.path.join(settings.UPLOAD_DIR, "embeddings")
                os.makedirs(embed_dir, exist_ok=True)
                embed_path = os.path.join(embed_dir, f"person_{db_person.id}.npy")
                np.save(embed_path, np.array(embedding))
                
                db_person.face_embedding_path = embed_path
                print(f"Registered face embedding for {name} (ID: {db_person.id})")
            else:
                print(f"No face detected in uploaded photo for {name}. Embedding not created.")
                
            db.commit()
            db.refresh(db_person)
        except Exception as e:
            print(f"Error processing face registration photo: {e}")
            # Don't fail the whole registration if face model fails, just log it

    return db_person

@router.get("/", response_model=List[KnownPersonResponse])
def list_known_people(patient_id: int, db: Session = Depends(get_db)):
    people = db.query(KnownPerson).filter(KnownPerson.patient_id == patient_id).all()
    return people

@router.get("/{person_id}", response_model=KnownPersonResponse)
def read_known_person(patient_id: int, person_id: int, db: Session = Depends(get_db)):
    person = db.query(KnownPerson).filter(
        KnownPerson.patient_id == patient_id, 
        KnownPerson.id == person_id
    ).first()
    if person is None:
        raise HTTPException(status_code=404, detail="Person not found")
    return person

@router.delete("/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_known_person(patient_id: int, person_id: int, db: Session = Depends(get_db)):
    person = db.query(KnownPerson).filter(
        KnownPerson.patient_id == patient_id,
        KnownPerson.id == person_id
    ).first()
    if person is None:
        raise HTTPException(status_code=404, detail="Person not found")
        
    # Delete local files if they exist
    if person.photo_path and os.path.exists(person.photo_path):
        try:
            os.remove(person.photo_path)
        except Exception:
            pass
    if person.face_embedding_path and os.path.exists(person.face_embedding_path):
        try:
            os.remove(person.face_embedding_path)
        except Exception:
            pass
            
    db.delete(person)
    db.commit()
    return None

@router.put("/{person_id}", response_model=KnownPersonResponse)
def update_known_person(
    patient_id: int,
    person_id: int,
    person_data: KnownPersonUpdate,
    db: Session = Depends(get_db)
):
    db_person = db.query(KnownPerson).filter(
        KnownPerson.patient_id == patient_id,
        KnownPerson.id == person_id
    ).first()
    if db_person is None:
        raise HTTPException(status_code=404, detail="Person not found")
        
    if person_data.name is not None:
        db_person.name = person_data.name
    if person_data.relationship is not None:
        db_person.relationship = person_data.relationship
        
    db.commit()
    db.refresh(db_person)
    return db_person
