from fastapi import APIRouter, File, UploadFile
from app.ai.emotion.service import emotion_estimation_service

router = APIRouter(tags=["emotion"])

@router.post("/estimate-emotion")
async def estimate_emotion(
    file: UploadFile = File(...)
):
    try:
        # Read image bytes
        image_bytes = await file.read()
        
        # Run emotion model
        emotion, confidence = emotion_estimation_service.estimate_emotion_from_image(image_bytes)
        
        return {
            "emotion": emotion,
            "confidence": round(confidence, 2)
        }
    except Exception as e:
        print(f"Error in estimate_emotion endpoint: {e}")
        return {
            "emotion": "neutral",
            "confidence": 0.5,
            "message": "Emotion model temporarily unavailable."
        }
