import os
import cv2
import numpy as np
from ultralytics import YOLO

class ObjectDetectionService:
    def __init__(self, model_dir="models"):
        self.model_dir = model_dir
        self.model_path = os.path.join(model_dir, "yolov8n.pt")
        self.model = None
        self._initialized = False

        # Map standard COCO labels to user-friendly patient terms
        self.friendly_names = {
            "bottle": "water bottle",
            "cell phone": "phone",
            "cup": "cup",
            "chair": "chair",
            "bed": "bed",
            "diningtable": "dining table",
            "pottedplant": "potted plant",
            "tvmonitor": "television screen",
            "laptop": "laptop",
            "book": "book",
            "glasses": "eyeglasses",
            "plate": "plate",
            "bowl": "bowl",
            "spoon": "spoon",
            "fork": "fork",
            "knife": "knife",
            "key": "key",
            "backpack": "backpack",
            "handbag": "bag",
            "clock": "clock"
        }

    def initialize(self):
        if self._initialized:
            return True
        try:
            os.makedirs(self.model_dir, exist_ok=True)
            # YOLO will automatically download yolov8n.pt to the current directory or cache
            # if model_path does not exist, but we can force download it.
            # Loading it with ultralytics automatically downloads it if not found.
            self.model = YOLO(self.model_path)
            self._initialized = True
            print("Object Detection Service (YOLOv8) initialized successfully.")
            return True
        except Exception as e:
            print(f"Error initializing Object Detection Service: {e}")
            return False

    def detect_objects(self, image_np, confidence_threshold=0.45):
        """
        Runs YOLOv8 object detection on numpy image.
        Returns: list of dicts with: name, confidence, box [x1, y1, x2, y2]
        """
        if not self.initialize() or self.model is None:
            return []
        try:
            results = self.model(image_np, verbose=False)
            detected = []
            
            if len(results) > 0:
                result = results[0]
                boxes = result.boxes
                
                for box in boxes:
                    conf = float(box.conf[0])
                    if conf < confidence_threshold:
                        continue
                        
                    class_id = int(box.cls[0])
                    name = self.model.names[class_id]
                    coords = box.xyxy[0].tolist() # [x1, y1, x2, y2]
                    
                    detected.append({
                        "name": name,
                        "confidence": conf,
                        "box": [int(c) for c in coords]
                    })
            return detected
        except Exception as e:
            print(f"Error running object detection: {e}")
            return []

    def get_friendly_description(self, objects):
        """
        Converts list of detected objects to simple user-friendly patient language.
        """
        if not objects:
            return "I couldn't identify the objects in the image."
            
        # Get unique names
        descriptions = []
        for obj in objects:
            raw_name = obj["name"]
            friendly = self.friendly_names.get(raw_name, raw_name)
            descriptions.append(friendly)
            
        # Format list to sentence
        unique_desc = list(set(descriptions))
        if len(unique_desc) == 1:
            # e.g., "I can see a water bottle." or "I can see water bottles."
            word = unique_desc[0]
            article = "an" if word[0] in "aeiou" else "a"
            return f"I can see {article} {word}."
        elif len(unique_desc) > 1:
            formatted = ", ".join(unique_desc[:-1]) + f" and {unique_desc[-1]}"
            return f"I can see a few items: {formatted}."
            
        return "I can see some things here."

    def detect_objects_from_image(self, image_bytes: bytes):
        """
        Processes image bytes and returns both technical results and a simple description.
        """
        if not self.initialize():
            return {"objects": [], "description": "System starting up..."}
        try:
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return {"objects": [], "description": "Invalid image format."}
                
            objects = self.detect_objects(img)
            description = self.get_friendly_description(objects)
            
            return {
                "objects": objects,
                "description": description
            }
        except Exception as e:
            print(f"Error processing object detection image: {e}")
            return {"objects": [], "description": "Sorry, I had trouble reading the image."}

object_detection_service = ObjectDetectionService()
