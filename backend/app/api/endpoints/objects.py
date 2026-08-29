from fastapi import APIRouter, File, UploadFile
from app.ai.object_detection.service import object_detection_service

router = APIRouter(tags=["objects"])

@router.post("/detect-object")
async def detect_object(
    file: UploadFile = File(...)
):
    try:
        # Read image bytes
        image_bytes = await file.read()
        
        # Run YOLO
        result = object_detection_service.detect_objects_from_image(image_bytes)
        return result
    except Exception as e:
        print(f"Error in detect_object endpoint: {e}")
        return {
            "objects": [],
            "description": "I couldn't understand the image right now. Please try again."
        }
