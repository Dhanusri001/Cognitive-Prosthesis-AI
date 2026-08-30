import os
import numpy as np
from sqlalchemy.orm import Session
from app.db.session import SessionLocal, engine
from app.db.models import Base, Patient, KnownPerson, Memory
from app.services.memory import memory_service

def seed_data():
    print("Initializing database connection...")
    db = SessionLocal()
    try:
        # 1. Create Patient
        patient = db.query(Patient).filter(Patient.full_name == "Bhava").first()
        if not patient:
            patient = Patient(
                full_name="Bhava",
                age=65,
                profile_photo=None
            )
            db.add(patient)
            db.commit()
            db.refresh(patient)
            print(f"Created Patient: {patient.full_name} (ID: {patient.id})")
        else:
            print(f"Patient {patient.full_name} already exists (ID: {patient.id})")

        # 2. Create Known Person (Priya - Daughter)
        priya = db.query(KnownPerson).filter(
            KnownPerson.patient_id == patient.id,
            KnownPerson.name == "Priya"
        ).first()
        
        if not priya:
            # We'll create a dummy face embedding file so the database is populated.
            # When the face recognition service runs, it will match against this.
            # In a real demo, registering a face via the Caregiver Dashboard creates a real embedding.
            embed_dir = "uploads/embeddings"
            os.makedirs(embed_dir, exist_ok=True)
            embed_path = os.path.join(embed_dir, "person_priya_seed.npy")
            
            # Generate a random 512D normalized embedding for seed purposes
            dummy_vector = np.random.randn(512)
            dummy_vector = dummy_vector / np.linalg.norm(dummy_vector)
            np.save(embed_path, dummy_vector)

            priya = KnownPerson(
                patient_id=patient.id,
                name="Priya",
                relationship="Daughter",
                photo_path=None,
                face_embedding_path=embed_path
            )
            db.add(priya)
            db.commit()
            db.refresh(priya)
            print(f"Created Known Person: {priya.name} (ID: {priya.id})")
        else:
            print(f"Known Person {priya.name} already exists (ID: {priya.id})")

        # 3. Create Memories
        memories_data = [
            ("Priya's Relationship", "Priya is the patient's daughter."),
            ("Priya's Hobbies", "Priya enjoys gardening and planting flowers."),
            ("Priya's Recent Visit", "Priya visited the patient yesterday and brought some homemade cookies."),
            ("Priya's Schedule", "Priya usually visits on weekends in the afternoon."),
            ("Priya's Birthday", "Priya's birthday is in March and she loves red roses.")
        ]

        print("Seeding memories in PostgreSQL and indexing in Qdrant...")
        for title, content in memories_data:
            memory = db.query(Memory).filter(
                Memory.patient_id == patient.id,
                Memory.title == title
            ).first()
            
            if not memory:
                memory = Memory(
                    patient_id=patient.id,
                    title=title,
                    content=content
                )
                db.add(memory)
                db.commit()
                db.refresh(memory)
                
                # Index in Qdrant
                try:
                    memory_service.index_memory(
                        patient_id=patient.id,
                        memory_id=memory.id,
                        title=title,
                        content=content
                    )
                    print(f"Indexed Memory in Qdrant: {title}")
                except Exception as e:
                    print(f"Failed Qdrant index for '{title}': {e}")
            else:
                # Make sure it's indexed in Qdrant anyway
                try:
                    memory_service.index_memory(
                        patient_id=patient.id,
                        memory_id=memory.id,
                        title=title,
                        content=content
                    )
                except Exception:
                    pass
                print(f"Memory '{title}' already exists in DB.")

        print("Data seeding completed successfully!")
    except Exception as e:
        print(f"Error seeding data: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    # Ensure tables are created
    Base.metadata.create_all(bind=engine)
    seed_data()

