from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Patient, KnownPerson, Interaction
from app.schemas.schemas import ChatRequest, ChatResponse
from app.services.memory import memory_service
from app.ai.llm.service import llm_service

router = APIRouter(tags=["chat"])

@router.post("/chat", response_model=ChatResponse)
async def chat_conversation(
    payload: ChatRequest,
    db: Session = Depends(get_db)
):
    # 1. Verify patient exists
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    # 2. Fetch recognized person details if provided or mentioned in message text
    person_name = None
    relationship = None
    person_id = payload.recognized_person_id

    known_people = db.query(KnownPerson).filter(KnownPerson.patient_id == payload.patient_id).all()

    if not person_id:
        # Search for any known person's name in the message
        for p in known_people:
            if p.name.lower() in payload.message.lower() and p.name.lower() != patient.full_name.lower():
                person_id = p.id
                break

    # Fetch recent interactions for conversation context
    recent_interactions = db.query(Interaction).filter(
        Interaction.patient_id == payload.patient_id
    ).order_by(Interaction.created_at.desc()).limit(5).all()
    recent_interactions = list(reversed(recent_interactions))

    # Resolve pronoun reference using recent interactions (Context preservation)
    pronouns = ["she", "her", "he", "him", "they", "them", "this person", "that person"]
    message_words = payload.message.lower().split()
    has_pronoun = any(p in message_words for p in pronouns) or "who is she" in payload.message.lower() or "who is he" in payload.message.lower()

    if has_pronoun and not person_id:
        for inter in reversed(recent_interactions):
            if inter.recognized_person_id:
                person_id = inter.recognized_person_id
                break
            # Fallback to checking names mentioned in previous logs
            for kp in known_people:
                if (inter.user_message and kp.name.lower() in inter.user_message.lower()) or \
                   (inter.assistant_response and kp.name.lower() in inter.assistant_response.lower()):
                    person_id = kp.id
                    break
            if person_id:
                break

    if person_id:
        person = db.query(KnownPerson).filter(
            KnownPerson.id == person_id,
            KnownPerson.patient_id == payload.patient_id
        ).first()
        if person:
            person_name = person.name
            relationship = person.relationship

    # 3. Retrieve relevant memories semantically from Qdrant
    memories = []
    try:
        # Search Qdrant with user message or person name if person recognized
        search_query = payload.message
        if person_name:
            search_query = f"{person_name} {relationship} {payload.message}"
            
        memories = memory_service.retrieve_memories(
            patient_id=payload.patient_id,
            query=search_query,
            top_k=3,
            threshold=0.30
        )
    except Exception as e:
        print(f"Error retrieving memories for chat: {e}")

    # 4. Generate response using Groq LLM or Local Fallback
    assistant_response = await llm_service.generate_response(
        query=payload.message,
        patient_name=patient.full_name,
        person_name=person_name,
        relationship=relationship,
        memories=memories,
        emotion=payload.emotion_signal
    )

    # 5. Determine interaction type
    interaction_type = "chat"
    if payload.recognized_person_id:
        interaction_type = "face"

    # 6. Save Interaction to PostgreSQL (updates caregiver dashboard stream)
    try:
        interaction = Interaction(
            patient_id=payload.patient_id,
            interaction_type=interaction_type,
            user_message=payload.message,
            assistant_response=assistant_response,
            recognized_person_id=person_id,
            emotion_signal=payload.emotion_signal
        )
        db.add(interaction)
        db.commit()
    except Exception as e:
        print(f"Error saving interaction: {e}")

    # 7. Return unified response
    memories_used = [m["content"] for m in memories]
    return {
        "response": assistant_response,
        "context": {
            "person": person_name,
            "relationship": relationship,
            "memories_used": memories_used,
            "emotion": payload.emotion_signal
        }
    }
