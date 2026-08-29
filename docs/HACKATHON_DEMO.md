# Hackathon Demo Guide - Multimodal AI Cognitive Prosthesis

This guide outlines a high-impact, 2–3 minute demonstration sequence for judges to understand the product value in under 30 seconds.

---

## Preparation & Seeding
1. Make sure both the backend and frontend are running.
2. Run the database seeding script to populate the patient (Bhava), known relation (Priya), and semantic memories:
   ```bash
   C:\Users\ragun\.gemini\antigravity\scratch\v\Scripts\python.exe app/seed.py
   ```
3. Open the web interface at `http://localhost:5173`.

---

## 2-Minute Live Demo Flow

### Scene 1 — Patient Interface Overview (0:00 - 0:30)
- **Action:** Point out the clean linen background, natural sage green theme, and the calm animated companion avatar.
- **Narrative:** 
  > "Many people experiencing memory difficulties struggle with high cognitive load. This is a calm, accessible AI companion designed specifically for them. We avoid glowing neon or complex configurations, offering a simple, high-contrast touch interface with clear, predictable actions."

### Scene 2 — "Who is this?" Face Recognition & Memories (0:30 - 1:00)
- **Action:** Click on **"Who is this?"** in the Patient View. Upload a portrait photo of a face (e.g., Priya). Click **"Analyze Photo"**.
- **Visual Feedback:** Shows loaders *"Looking carefully..."* followed by *"Checking your memories..."*.
- **Output:** The companion displays:
  > *"This is Priya, your daughter. She visited you yesterday."*
- **Narrative:**
  > "When the patient captures a familiar person, the system uses a local FaceNet ONNX model to extract their face embedding and queries the database. But instead of just printing a name, it queries our local Qdrant database to retrieve semantic memories, outputting a context-fused, natural response: 'This is Priya, your daughter. She visited you yesterday.'"

### Scene 3 — Empathetic Emotion-Aware Adaptation (1:00 - 1:30)
- **Action:** Demonstrate emotion adaptation. Upload the photo again, but this time simulate a confused or anxious patient query (the system detects the expression or is fed a 'confused-looking' expression cue).
- **Output:** The companion responds:
  > *"You're okay. This is Priya, your daughter. She's here with you."*
- **Narrative:**
  > "Notice how the response text adapts based on observable emotional cues. If the system detects a confused or anxious expression, it doesn't change the underlying facts, but it adapts the communication style—leading with reassuring phrases like 'You're okay' and shortening sentences to reduce cognitive panic."

### Scene 4 — "What am I seeing?" Object Assistance (1:30 - 1:50)
- **Action:** Click **"What am I seeing?"** in the Patient View. Upload an image containing a bottle or cup. Click **"Analyze Photo"**.
- **Output:** The companion displays:
  > *"I can see a water bottle."*
- **Narrative:**
  > "For everyday objects, we use local YOLOv8 object detection. Instead of displaying confusing boxes or confidence percentages, the system translates the raw detections into friendly descriptions like 'I can see a water bottle.'"

### Scene 5 — Caregiver Monitoring & Verification (1:50 - 2:20)
- **Action:** Click the **"Caregiver Mode"** button in the top header.
- **Visual elements:** 
  - Point to the **Recent Interactions** log, showing the exact stream of patient queries, AI responses, recognized people tags, and warning alerts for confused emotions.
  - Show the **Familiar People** list and **Memory Bank** with vector database sync.
- **Narrative:**
  > "Behind this simple companion is a detailed Caregiver Dashboard. Here, family members can monitor real-time interaction logs, register new relations (pre-calculating face embeddings instantly), and index memories in our local vector index. This forms the closed-loop support system that helps patients feel safe and connected."
