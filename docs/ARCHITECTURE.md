# System Architecture - Multimodal AI Cognitive Prosthesis

This document describes the high-level architecture, component communication, data flows, and design decisions of the **Multimodal AI Cognitive Prosthesis with Emotion-Aware Contextual Assistance** system.

---

## High-Level Architecture Diagram

```text
       ┌─────────────────────────────────────────────────────────┐
       │                       FRONTEND                          │
       │           (React / Vite / TypeScript / Tailwind)         │
       └────────────────────────────┬────────────────────────────┘
                                    │
                                    │ HTTP / JSON / Form Data
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                       BACKEND                           │
       │                   (FastAPI Web Server)                  │
       └──────┬──────────────────────┬────────────────────┬──────┘
              │                      │                    │
              ▼                      ▼                    ▼
     ┌──────────────────┐    ┌───────────────┐    ┌───────────────┐
     │   RELATIONAL DB  │    │   VECTOR DB   │    │  AI SERVICES  │
     │   (PostgreSQL)   │    │   (Qdrant)    │    │ (onnx/yolo)   │
     └──────────────────┘    └───────────────┘    └───────────────┘
```

---

## Key Components

### 1. Frontend (React / Vite)
- **Patient Interface**: Optimized for low cognitive load (high contrast, large touch targets, readable fonts). Offers simplified actions: "Who is this?", "What am I seeing?", "Talk to me", "My family & memories". Contains an interactive assistant avatar with smooth animations.
- **Caregiver Dashboard**: A rich administrative portal to index memories semantically, register family photos (which extract face embeddings on the fly), monitor real-time interaction event feeds, and view emotional trends.

### 2. Backend (FastAPI Core)
- Orchestrates requests, manages static uploads, and hosts the AI inference services.
- Isolates multi-tenant boundaries: Patient query scopes are strictly checked to ensure memories, family photos, and interaction logs never leak.

### 3. Databases

#### Relational DB (PostgreSQL)
Acts as the **Source of Truth** for structured configurations:
- **Patient**: ID, name, age, profile details.
- **KnownPeople**: Metadata about recognized relations (names, relationships, local photo path, path to NumPy face embedding file).
- **Memories**: Text descriptions mapped to patient IDs.
- **Interactions**: Chronological event logs detailing patient questions, AI responses, recognized entities, and emotional cues.

#### Vector DB (Qdrant Local)
Manages **Semantic Memory Retrieval**:
- Converts raw memory text into dense 384-dimensional vectors using `all-MiniLM-L6-v2` SentenceTransformers.
- Scopes search queries strictly with filter queries for the specific `patient_id`.
- Decoupled from PostgreSQL, storing only vector representations and payload IDs, referencing relational keys.

### 4. Local AI Inference Pipeline
To guarantee performance during live hackathon demos on single laptop environments:
- **Face Recognition**: Detects face boundaries via OpenCV Haar Cascades, then extracts a 512D face signature using `facenet.onnx` with `onnxruntime`. Compares query vectors against registered DB candidates using cosine similarity.
- **Emotion Estimation**: Crops detected face boundaries and runs `emotion-ferplus-8.onnx` to classify expression cues.
- **Object Detection**: Uses YOLOv8 Nano (`yolov8n.pt`) to run real-time classification, transforming technical detections (e.g. `bottle`) into human-friendly strings (e.g. `water bottle`).

### 5. Context Fusion & LLM Orchestrator
- **Fusion Stage**: When a query is received, the backend fuses structured SQL relational details, Qdrant semantic memories, visual detections, and emotional expressions into a single text payload.
- **Groq Orchestration**: Sends context to Llama-family model on Groq. The prompt dictates strict grounding rules (no hallucinations).
- **Empathetic Adaptation**: The style of response is programmatically adjusted depending on the facial emotional cues (e.g., adding calming reassurance prefix like *"You're okay. Everything is fine."* if the user appears confused or anxious).
- **Rule-based Fallback**: If the Groq API key is missing or network connectivity fails, a robust local rule-based engine generates responses, ensuring the demo never breaks.
