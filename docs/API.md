# API Documentation - Multimodal AI Cognitive Prosthesis

All routes prefix with the backend server url (e.g. `http://localhost:8000`).

---

## 1. System Endpoints

### Health Check
* **Endpoint:** `GET /health`
* **Response:**
```json
{
  "status": "healthy"
}
```

---

## 2. Patient CRUD

### Create Patient
* **Endpoint:** `POST /patients/`
* **Request Body:**
```json
{
  "full_name": "Bhava",
  "age": 65,
  "profile_photo": null
}
```
* **Response:** `201 Created` with patient object including `id`, `created_at`, `updated_at`.

### List Patients
* **Endpoint:** `GET /patients/`
* **Response:** List of registered patients.

---

## 3. Known People (Face Recognition Registration)

### Register Known Person
* **Endpoint:** `POST /patients/{patient_id}/people/`
* **Request Type:** `multipart/form-data`
* **Form Fields:**
  - `name`: string (e.g. "Priya")
  - `relationship`: string (e.g. "Daughter")
  - `photo`: File (optional, raw image file)
* **Description:** Creates the SQL database record. If a photo is uploaded, the Face Recognition Service detects the face, extracts its 512D FaceNet embedding, saves it as `.npy` on disk, and links it to the database record for comparison.
* **Response:** `201 Created` with person details.

### List Known People
* **Endpoint:** `GET /patients/{patient_id}/people`
* **Response:** List of familiar relations.

---

## 4. Memory Bank (Qdrant Vector Sync)

### Create Memory
* **Endpoint:** `POST /patients/{patient_id}/memories/`
* **Request Body:**
```json
{
  "title": "Priya's Visit",
  "content": "Priya visited Bhava yesterday and brought cookies."
}
```
* **Description:** Inserts the memory into the PostgreSQL relational database. If successful, computes the vector embedding and upserts it in Qdrant with `patient_id` metadata payload for scoped semantic search.
* **Response:** `201 Created` with memory details.

### List Memories
* **Endpoint:** `GET /patients/{patient_id}/memories/`
* **Response:** List of stored memories.

### Delete Memory
* **Endpoint:** `DELETE /patients/{patient_id}/memories/{memory_id}`
* **Description:** Deletes records from PostgreSQL and removes the vector ID from the Qdrant index.

---

## 5. Computer Vision & Inference Endpoints

### Recognize Face
* **Endpoint:** `POST /recognize-face`
* **Request Type:** `multipart/form-data`
* **Form Fields:**
  - `patient_id`: integer (e.g. `1`)
  - `file`: File (raw image snapshot)
* **Response:**
```json
{
  "recognized": true,
  "person_id": 2,
  "name": "Priya",
  "relationship": "Daughter",
  "confidence": 0.88
}
```

### Detect Object
* **Endpoint:** `POST /detect-object`
* **Request Type:** `multipart/form-data`
* **Form Fields:**
  - `file`: File (raw image snapshot)
* **Response:**
```json
{
  "objects": [
    {
      "name": "bottle",
      "confidence": 0.91,
      "box": [120, 80, 300, 420]
    }
  ],
  "description": "I can see a water bottle."
}
```

### Estimate Emotion
* **Endpoint:** `POST /estimate-emotion`
* **Request Type:** `multipart/form-data`
* **Form Fields:**
  - `file`: File (raw image snapshot)
* **Response:**
```json
{
  "emotion": "confused-looking",
  "confidence": 0.78
}
```

---

## 6. Context-Fused Chat

### Send Chat Message
* **Endpoint:** `POST /chat`
* **Request Body:**
```json
{
  "patient_id": 1,
  "message": "Who is this?",
  "recognized_person_id": 2,
  "emotion_signal": "confused-looking"
}
```
* **Description:** Orchestrates the Context Fusion flow. Queries Qdrant for semantic memories related to the query, fetches relational database details on the recognized person, combines details, estimates pacing/tone adjustments based on the emotion cue, and calls Groq (or fallback) to output a simple, comforting message. Automatically logs the conversation.
* **Response:**
```json
{
  "response": "You're okay. This is Priya, your daughter. She visited you yesterday.",
  "context": {
    "person": "Priya",
    "relationship": "Daughter",
    "memories_used": [
      "Priya visited Bhava yesterday and brought cookies."
    ],
    "emotion": "confused-looking"
  }
}
```

---

## 7. Interaction Logs

### List Interactions
* **Endpoint:** `GET /patients/{patient_id}/interactions/`
* **Response:** List of logged patient events for the caregiver dashboard stream, including timestamp, user query, companion responses, emotion signals, and recognized face tags.
