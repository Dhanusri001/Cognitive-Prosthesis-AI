import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship as sa_relationship
from app.db.session import Base

class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    profile_photo = Column(String, nullable=True)  # Path to local image
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    people = sa_relationship("KnownPerson", back_populates="patient", cascade="all, delete-orphan")
    memories = sa_relationship("Memory", back_populates="patient", cascade="all, delete-orphan")
    interactions = sa_relationship("Interaction", back_populates="patient", cascade="all, delete-orphan")


class KnownPerson(Base):
    __tablename__ = "known_people"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    relationship = Column(String, nullable=False)
    photo_path = Column(String, nullable=True)
    face_embedding_path = Column(String, nullable=True)  # Local .npy path
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    patient = sa_relationship("Patient", back_populates="people")
    interactions = sa_relationship("Interaction", back_populates="recognized_person")


class Memory(Base):
    __tablename__ = "memories"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    patient = sa_relationship("Patient", back_populates="memories")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    interaction_type = Column(String, nullable=False)  # "face", "object", "chat"
    user_message = Column(Text, nullable=True)
    assistant_response = Column(Text, nullable=True)
    recognized_person_id = Column(Integer, ForeignKey("known_people.id", ondelete="SET NULL"), nullable=True)
    emotion_signal = Column(String, nullable=True)  # e.g., "confused-looking", "happy"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    patient = sa_relationship("Patient", back_populates="interactions")
    recognized_person = sa_relationship("KnownPerson", back_populates="interactions")
