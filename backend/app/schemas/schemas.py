from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# Patient Schemas
class PatientBase(BaseModel):
    full_name: str
    age: int
    profile_photo: Optional[str] = None

class PatientCreate(PatientBase):
    pass

class PatientResponse(PatientBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# KnownPerson Schemas
class KnownPersonBase(BaseModel):
    name: str
    relationship: str
    photo_path: Optional[str] = None

class KnownPersonCreate(KnownPersonBase):
    pass

class KnownPersonResponse(KnownPersonBase):
    id: int
    patient_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Memory Schemas
class MemoryBase(BaseModel):
    title: str
    content: str

class MemoryCreate(MemoryBase):
    pass

class MemoryResponse(MemoryBase):
    id: int
    patient_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Interaction Schemas
class InteractionResponse(BaseModel):
    id: int
    patient_id: int
    interaction_type: str
    user_message: Optional[str] = None
    assistant_response: Optional[str] = None
    recognized_person_id: Optional[int] = None
    recognized_person_name: Optional[str] = None
    recognized_person_relationship: Optional[str] = None
    emotion_signal: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Chat Schemas
class ChatRequest(BaseModel):
    patient_id: int
    message: str
    recognized_person_id: Optional[int] = None
    emotion_signal: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    context: dict

class MemoryUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None

class KnownPersonUpdate(BaseModel):
    name: Optional[str] = None
    relationship: Optional[str] = None
