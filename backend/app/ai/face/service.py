import os
import urllib.request
import cv2
import numpy as np
import onnxruntime as ort

class FaceRecognitionService:
    def __init__(self, model_dir="models"):
        self.model_dir = model_dir
        self.model_path = os.path.join(model_dir, "facenet.onnx")
        self.download_url = "https://huggingface.co/doguscank/facenet-onnx/resolve/main/facenet.onnx"
        self.session = None
        self.face_cascade = None
        self._initialized = False

    def initialize(self):
        if self._initialized:
            return True
        try:
            # Create models directory if not exists
            os.makedirs(self.model_dir, exist_ok=True)

            # Download model if not exists
            if not os.path.exists(self.model_path):
                print(f"Downloading FaceNet ONNX model from {self.download_url}...")
                urllib.request.urlretrieve(self.download_url, self.model_path)
                print("FaceNet ONNX model downloaded successfully.")

            # Initialize ONNX session
            self.session = ort.InferenceSession(self.model_path, providers=['CPUExecutionProvider'])
            
            # Initialize Haar Cascade face detector
            self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            
            self._initialized = True
            print("Face Recognition Service initialized successfully.")
            return True
        except Exception as e:
            print(f"Error initializing Face Recognition Service: {e}")
            return False

    def detect_faces(self, image_np):
        """
        Detects faces in grayscale using Haar Cascade.
        Returns a list of boxes (x, y, w, h).
        """
        if not self.initialize():
            return []
        gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
        faces = self.face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
        return faces

    def extract_embedding(self, face_img):
        """
        Extracts 512-dimensional embedding vector from cropped face image.
        """
        if not self.initialize() or self.session is None:
            return None
        try:
            # Preprocess: RGB conversion, resize to 160x160
            face_rgb = cv2.cvtColor(face_img, cv2.COLOR_BGR2RGB)
            face_resized = cv2.resize(face_rgb, (160, 160))
            
            # Normalize to [-1, 1] range as expected by FaceNet
            face_float = face_resized.astype(np.float32)
            face_normalized = (face_float - 127.5) / 128.0
            
            # Reshape to NCHW (1, 3, 160, 160)
            tensor = np.transpose(face_normalized, (2, 0, 1))
            tensor = np.expand_dims(tensor, axis=0)

            # Run inference
            input_name = self.session.get_inputs()[0].name
            outputs = self.session.run(None, {input_name: tensor})
            embedding = outputs[0][0]
            
            # L2 Normalize the embedding
            norm = np.linalg.norm(embedding)
            if norm > 0:
                embedding = embedding / norm
                
            return embedding.tolist()
        except Exception as e:
            print(f"Error extracting face embedding: {e}")
            return None

    def get_face_embedding_from_image(self, image_bytes: bytes):
        """
        Processes image bytes, detects the largest face, and returns its embedding.
        """
        if not self.initialize():
            return None
        try:
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return None
            
            faces = self.detect_faces(img)
            if len(faces) == 0:
                return None
            
            # Find largest face by area
            largest_face = max(faces, key=lambda rect: rect[2] * rect[3])
            x, y, w, h = largest_face
            face_crop = img[y:y+h, x:x+w]
            
            return self.extract_embedding(face_crop)
        except Exception as e:
            print(f"Error getting face embedding from image: {e}")
            return None

    def match_face(self, query_embedding, db_people, threshold=0.6):
        """
        Compares query embedding with registered face embeddings.
        Returns: (person_id, score) or (None, 0.0)
        """
        if query_embedding is None or not db_people:
            return None, 0.0
        
        best_match_id = None
        best_score = -1.0
        
        query_vec = np.array(query_embedding)
        
        for person in db_people:
            if not person.face_embedding_path or not os.path.exists(person.face_embedding_path):
                continue
            try:
                db_vec = np.load(person.face_embedding_path)
                # Cosine similarity (since vectors are L2 normalized, it's just dot product)
                similarity = np.dot(query_vec, db_vec)
                if similarity > best_score:
                    best_score = similarity
                    best_match_id = person.id
            except Exception as e:
                print(f"Error loading embedding for person {person.name}: {e}")
                
        if best_score >= threshold:
            return best_match_id, float(best_score)
            
        return None, float(best_score)

face_recognition_service = FaceRecognitionService()
