from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import KnownPerson, Patient
from app.ai.face.service import face_recognition_service

router = APIRouter(tags=["recognition"])

@router.post("/recognize-face")
async def recognize_face(
    patient_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    try:
        # Read image bytes
        image_bytes = await file.read()
        
        # Get face embedding
        query_embedding = face_recognition_service.get_face_embedding_from_image(image_bytes)
        
        if query_embedding is None:
            return {
                "recognized": False,
                "person_id": None,
                "name": None,
                "relationship": None,
                "confidence": 0.0,
                "message": "No face detected in the image."
            }
            
        # Get all registered known people for this patient
        db_people = db.query(KnownPerson).filter(KnownPerson.patient_id == patient_id).all()
        
        # Match face
        matched_person_id, score = face_recognition_service.match_face(
            query_embedding, 
            db_people, 
            threshold=0.55
        )
        
        if matched_person_id:
            matched_person = db.query(KnownPerson).filter(KnownPerson.id == matched_person_id).first()
            return {
                "recognized": True,
                "person_id": matched_person.id,
                "name": matched_person.name,
                "relationship": matched_person.relationship,
                "confidence": round(score, 2)
            }
            
        return {
            "recognized": False,
            "person_id": None,
            "name": None,
            "relationship": None,
            "confidence": round(score, 2),
            "message": "Face detected, but person is unrecognized."
        }
    except Exception as e:
        print(f"Error in recognize_face endpoint: {e}")
        # Return fallback error description rather than throwing 500
        return {
            "recognized": False,
            "person_id": None,
            "name": None,
            "relationship": None,
            "confidence": 0.0,
            "message": "Face recognition service is temporarily unavailable."
        }
