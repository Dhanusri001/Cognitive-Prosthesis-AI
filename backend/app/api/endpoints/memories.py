from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models import Memory, Patient
from app.schemas.schemas import MemoryCreate, MemoryResponse, MemoryUpdate
from app.services.memory import memory_service

router = APIRouter(prefix="/patients/{patient_id}/memories", tags=["memories"])

@router.post("/", response_model=MemoryResponse, status_code=status.HTTP_201_CREATED)
def create_memory(patient_id: int, memory: MemoryCreate, db: Session = Depends(get_db)):
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    db_memory = Memory(
        patient_id=patient_id,
        title=memory.title,
        content=memory.content
    )
    db.add(db_memory)
    db.commit()
    db.refresh(db_memory)

    # Sync with local Qdrant vector index
    try:
        memory_service.index_memory(
            patient_id=patient_id,
            memory_id=db_memory.id,
            title=db_memory.title,
            content=db_memory.content
        )
    except Exception as e:
        print(f"Failed to index memory ID {db_memory.id} in Qdrant: {e}")
        # We don't fail the PostgreSQL transaction if Qdrant sync fails, but log it

    return db_memory

@router.get("/", response_model=List[MemoryResponse])
def list_memories(patient_id: int, db: Session = Depends(get_db)):
    memories = db.query(Memory).filter(Memory.patient_id == patient_id).all()
    return memories

@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_memory(patient_id: int, memory_id: int, db: Session = Depends(get_db)):
    db_memory = db.query(Memory).filter(
        Memory.patient_id == patient_id,
        Memory.id == memory_id
    ).first()
    if db_memory is None:
        raise HTTPException(status_code=404, detail="Memory not found")
        
    db.delete(db_memory)
    db.commit()

    # Delete from local Qdrant vector index
    try:
        memory_service.delete_memory(patient_id=patient_id, memory_id=memory_id)
    except Exception as e:
        print(f"Failed to delete memory ID {memory_id} from Qdrant: {e}")
        
    return None

@router.put("/{memory_id}", response_model=MemoryResponse)
def update_memory(
    patient_id: int,
    memory_id: int,
    memory: MemoryUpdate,
    db: Session = Depends(get_db)
):
    db_memory = db.query(Memory).filter(
        Memory.patient_id == patient_id,
        Memory.id == memory_id
    ).first()
    if db_memory is None:
        raise HTTPException(status_code=404, detail="Memory not found")
        
    if memory.title is not None:
        db_memory.title = memory.title
    if memory.content is not None:
        db_memory.content = memory.content
        
    db.commit()
    db.refresh(db_memory)

    # Re-index in Qdrant (upsert overrides existing ID)
    try:
        memory_service.index_memory(
            patient_id=patient_id,
            memory_id=db_memory.id,
            title=db_memory.title,
            content=db_memory.content
        )
    except Exception as e:
        print(f"Failed to re-index memory ID {db_memory.id} in Qdrant: {e}")
        
    return db_memory
