from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models import Interaction, Patient, KnownPerson
from app.schemas.schemas import InteractionResponse

router = APIRouter(prefix="/patients/{patient_id}/interactions", tags=["interactions"])

@router.get("/", response_model=List[InteractionResponse])
def list_interactions(
    patient_id: int,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    # Verify patient
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    interactions = db.query(Interaction).filter(
        Interaction.patient_id == patient_id
    ).order_by(Interaction.created_at.desc()).limit(limit).all()
    
    response_list = []
    for inter in interactions:
        person_name = None
        person_relationship = None
        
        if inter.recognized_person_id:
            person = db.query(KnownPerson).filter(KnownPerson.id == inter.recognized_person_id).first()
            if person:
                person_name = person.name
                person_relationship = person.relationship
                
        response_list.append({
            "id": inter.id,
            "patient_id": inter.patient_id,
            "interaction_type": inter.interaction_type,
            "user_message": inter.user_message,
            "assistant_response": inter.assistant_response,
            "recognized_person_id": inter.recognized_person_id,
            "recognized_person_name": person_name,
            "recognized_person_relationship": person_relationship,
            "emotion_signal": inter.emotion_signal,
            "created_at": inter.created_at
        })
        
    return response_list
