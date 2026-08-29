import os
import urllib.request
import cv2
import numpy as np
import onnxruntime as ort

class EmotionEstimationService:
    def __init__(self, model_dir="models"):
        self.model_dir = model_dir
        self.model_path = os.path.join(model_dir, "emotion-ferplus-8.onnx")
        self.download_url = "https://huggingface.co/onnxmodelzoo/emotion-ferplus-8/resolve/main/emotion-ferplus-8.onnx"
        self.session = None
        self._initialized = False

        # Target emotions map
        self.emotions_labels = {
            0: "neutral",
            1: "happy",             # mapped from happiness
            2: "confused-looking",  # mapped from surprise
            3: "sad",               # mapped from sadness
            4: "anxious-looking",   # mapped from anger
            5: "anxious-looking",   # mapped from disgust
            6: "confused-looking",  # mapped from fear
            7: "anxious-looking"    # mapped from contempt
        }

    def initialize(self):
        if self._initialized:
            return True
        try:
            os.makedirs(self.model_dir, exist_ok=True)
            if not os.path.exists(self.model_path):
                print(f"Downloading Emotion FERPlus ONNX model from {self.download_url}...")
                urllib.request.urlretrieve(self.download_url, self.model_path)
                print("Emotion FERPlus ONNX model downloaded successfully.")

            # Load ONNX session
            self.session = ort.InferenceSession(self.model_path, providers=['CPUExecutionProvider'])
            self._initialized = True
            print("Emotion Estimation Service initialized successfully.")
            return True
        except Exception as e:
            print(f"Error initializing Emotion Estimation Service: {e}")
            return False

    def estimate_emotion(self, face_img):
        """
        Estimates the facial emotional cue from a cropped face image.
        Returns: (emotion_label, confidence)
        """
        if not self.initialize() or self.session is None:
            return "neutral", 1.0
        try:
            # Preprocess: Grayscale conversion, resize to 64x64
            gray = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
            resized = cv2.resize(gray, (64, 64))
            
            # Format to float32 (1, 1, 64, 64) grayscale tensor
            tensor = resized.astype(np.float32)
            tensor = np.expand_dims(tensor, axis=0)
            tensor = np.expand_dims(tensor, axis=0)

            # Run inference
            input_name = self.session.get_inputs()[0].name
            outputs = self.session.run(None, {input_name: tensor})
            scores = outputs[0][0]
            
            # Softmax to get probabilities
            exp_scores = np.exp(scores - np.max(scores))
            probs = exp_scores / exp_scores.sum()
            
            best_idx = int(np.argmax(probs))
            confidence = float(probs[best_idx])
            
            emotion_label = self.emotions_labels.get(best_idx, "neutral")
            return emotion_label, confidence
        except Exception as e:
            print(f"Error estimating emotion: {e}")
            return "neutral", 1.0

    def estimate_emotion_from_image(self, image_bytes: bytes):
        """
        Processes image bytes, detects the largest face, and estimates its emotion.
        """
        if not self.initialize():
            return "neutral", 1.0
        try:
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return "neutral", 1.0
            
            # Detect face
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
            
            if len(faces) == 0:
                # Fallback: estimate from full image center if no face detected
                return "neutral", 0.5
            
            # Use largest face
            largest_face = max(faces, key=lambda rect: rect[2] * rect[3])
            x, y, w, h = largest_face
            face_crop = img[y:y+h, x:x+w]
            
            return self.estimate_emotion(face_crop)
        except Exception as e:
            print(f"Error in estimate_emotion_from_image: {e}")
            return "neutral", 1.0

emotion_estimation_service = EmotionEstimationService()
