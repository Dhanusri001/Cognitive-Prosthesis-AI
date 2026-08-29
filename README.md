# Multimodal AI Cognitive Prosthesis with Emotion-Aware Contextual Assistance

A real-time, context-aware AI cognitive-support system designed to assist people experiencing memory difficulties. It combines computer vision (YOLOv8 object detection), face recognition (FaceNet ONNX), observable facial emotion cue estimation (FERPlus ONNX), semantic memory search (local Qdrant vector DB + SentenceTransformers), and context-fused LLM reasoning (via Groq Llama 3 or local rule-based fallback).

Built with a **React + TypeScript + Tailwind CSS** frontend and a **FastAPI + SQLAlchemy + PostgreSQL** backend.

---

## Architecture & Context Fusion

The system is built on **Context Fusion**, transforming multiple sensory and relational inputs into one simple, comforting response for the patient:

```text
Visual Context (Face/Object) ──┐
Personal Memories (Qdrant) ────┼──► [ LLM ORCHESTRATOR ] ──► Simple Supportive Response
Observed Emotion Cue (ONNX) ───┘
```

For example, when a patient looks at a family member:
1. Detects the face and extracts its embedding signature using FaceNet ONNX.
2. Compares it against registered faces using cosine similarity in the database (Priya, Daughter).
3. Semantically queries local Qdrant vector database for relevant memories (e.g. *"Priya visited yesterday"*).
4. Estimates the facial expression (neutral, happy, confused-looking, anxious-looking) using FERPlus ONNX.
5. Fuses all details into the LLM context, adapting communication style programmatically (e.g., prefixing *"You're okay. Everything is fine."* if the user appears confused or anxious).
6. Displays the response through a calming, low-cognitive-load patient dashboard.
7. Logs the interaction event for real-time monitoring on the Caregiver Dashboard.

---

## Technology Stack
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Lucide React, Axios.
- **Backend:** Python 3.10+, FastAPI, Pydantic, SQLAlchemy, PostgreSQL, Psycopg2.
- **Vector Index:** Qdrant (Persistent Local Disk Storage).
- **AI & NLP:** 
  - `onnxruntime` (FaceNet face embedding, FERPlus emotion classifier)
  - `ultralytics` (YOLOv8 Nano object detector)
  - `sentence-transformers` (`all-MiniLM-L6-v2` memory encoder)
  - Groq API (Llama 3 LLM orchestrator)

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js (v18+)
- PostgreSQL 18

### 1. Database Setup
Ensure PostgreSQL is running on port 5432. Connect to the PostgreSQL database server and create the target database:
```sql
CREATE DATABASE cognitive_prosthesis;
```

### 2. Environment Configuration
Create a `.env` file in the `backend/` directory:
```env
PORT=8000
ENVIRONMENT=development
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
DATABASE_URL=postgresql://postgres:Bhava@localhost:5432/cognitive_prosthesis
GROQ_API_KEY=your_groq_api_key_here
```
Create a `.env` file in the `frontend/` directory:
```env
VITE_API_BASE_URL=http://localhost:8000
```

### 3. Backend Setup
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment (recommend a shorter path `C:\Users\ragun\.gemini\antigravity\scratch\v` to prevent MAX_PATH installation issues on Windows):
   ```bash
   python -m venv C:\Users\ragun\.gemini\antigravity\scratch\v
   C:\Users\ragun\.gemini\antigravity\scratch\v\Scripts\Activate.ps1
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the seed data script to initialize tables and add sample patient details, family relations, and memories:
   ```bash
   $env:PYTHONPATH="."
   python app/seed.py
   ```
5. Run the backend server:
   ```bash
   python app/main.py
   ```
6. Verify status at `http://localhost:8000/health`. Swagger documentation is available at `http://localhost:8000/docs`.

### 4. Frontend Setup
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Run Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser at `http://localhost:5173`.

---

## Seed Test Data
The `app/seed.py` script automatically seeds the database with the following demo environment:
- **Patient:** Bhava (Age 65)
- **Known Relation:** Priya (Daughter) with a dummy face signature.
- **Memories:**
  - *"Priya is the patient's daughter."*
  - *"Priya enjoys gardening and planting flowers."*
  - *"Priya visited the patient yesterday and brought some homemade cookies."*
  - *"Priya usually visits on weekends in the afternoon."*
  - *"Priya's birthday is in March and she loves red roses."*

---

## Live Hackathon Demo Sequence (2-3 Minutes)
For details on running the live demonstration steps, refer to the [Hackathon Demo Guide](file:///C:/Users/ragun/.gemini/antigravity/scratch/multimodal-cognitive-prosthesis/docs/HACKATHON_DEMO.md).

1. **Scene 1:** Show Patient View (hello Bhava, pulsing companion avatar).
2. **Scene 2:** Click *"Who is this?"*, upload Priya's photo, and click *"Analyze Photo"*. Detections will recognize Priya and fetch her relationship and visit memories: *"This is Priya, your daughter. She visited you yesterday."*
3. **Scene 3:** Simulate a confused expression (confused-looking facial cue). Companion adjusts pacing: *"You're okay. This is Priya, your daughter. She's here with you."*
4. **Scene 4:** Click *"What am I seeing?"*, upload a bottle photo, click *"Analyze"*. Detections output: *"I can see a water bottle."*
5. **Scene 5:** Click *"Caregiver Mode"*. Walk through the real-time interaction log, memory bank CRUD, and familiar faces CRUD with face embedding pre-calculations.
