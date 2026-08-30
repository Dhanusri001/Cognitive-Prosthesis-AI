import os
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels
from sentence_transformers import SentenceTransformer
from app.core.config import settings

class MemoryService:
    def __init__(self, local_path=settings.QDRANT_LOCAL_PATH):
        self.local_path = local_path
        self.collection_name = "memories"
        self.encoder = None
        self.client = None
        self._initialized = False

    def initialize(self):
        if self._initialized:
            return True
        try:
            # Load SentenceTransformer encoder (384-dimensional vectors)
            self.encoder = SentenceTransformer('all-MiniLM-L6-v2')
            
            # Connect to local Qdrant instance stored on disk
            self.client = QdrantClient(path=self.local_path)
            
            # Create collection if it doesn't exist
            collections = self.client.get_collections().collections
            collection_names = [col.name for col in collections]
            
            if self.collection_name not in collection_names:
                print(f"Creating Qdrant collection '{self.collection_name}' with size 384...")
                self.client.create_collection(
                    collection_name=self.collection_name,
                    vectors_config=qmodels.VectorParams(
                        size=384,
                        distance=qmodels.Distance.COSINE
                    )
                )
            self._initialized = True
            print("Memory Qdrant Service initialized successfully.")
            return True
        except Exception as e:
            print(f"Error initializing Qdrant Memory Service: {e}")
            return False

    def index_memory(self, patient_id: int, memory_id: int, title: str, content: str):
        """
        Generates embedding and indices a memory in Qdrant.
        """
        if not self.initialize():
            return False
        try:
            text_to_encode = f"{title}. {content}"
            embedding = self.encoder.encode(text_to_encode).tolist()
            
            # Upsert into Qdrant
            # We use memory_id as the Qdrant point ID
            self.client.upsert(
                collection_name=self.collection_name,
                points=[
                    qmodels.PointStruct(
                        id=memory_id,
                        vector=embedding,
                        payload={
                            "patient_id": patient_id,
                            "memory_id": memory_id,
                            "title": title,
                            "content": content
                        }
                    )
                ]
            )
            return True
        except Exception as e:
            print(f"Error indexing memory ID {memory_id}: {e}")
            return False

    def retrieve_memories(self, patient_id: int, query: str, top_k: int = 3, threshold: float = 0.4):
        """
        Searches patient-scoped memories by semantic similarity.
        """
        if not self.initialize():
            return []
        try:
            query_vector = self.encoder.encode(query).tolist()
            
            # Privacy boundary: filter strictly by patient_id
            patient_filter = qmodels.Filter(
                must=[
                    qmodels.FieldCondition(
                        key="patient_id",
                        match=qmodels.MatchValue(value=patient_id)
                    )
                ]
            )
            
            if hasattr(self.client, "query_points"):
                results_obj = self.client.query_points(
                    collection_name=self.collection_name,
                    query=query_vector,
                    query_filter=patient_filter,
                    limit=top_k
                )
                results = results_obj.points
            else:
                results = self.client.search(
                    collection_name=self.collection_name,
                    query_vector=query_vector,
                    query_filter=patient_filter,
                    limit=top_k
                )
            
            memories = []
            for hit in results:
                if hit.score >= threshold:
                    memories.append({
                        "id": hit.payload["memory_id"],
                        "title": hit.payload["title"],
                        "content": hit.payload["content"],
                        "score": float(hit.score)
                    })
            return memories
        except Exception as e:
            print(f"Error retrieving memories: {e}")
            return []

    def delete_memory(self, patient_id: int, memory_id: int):
        """
        Deletes a specific memory from Qdrant.
        """
        if not self.initialize():
            return False
        try:
            self.client.delete(
                collection_name=self.collection_name,
                points_selector=qmodels.PointIdsList(
                    points=[memory_id]
                )
            )
            return True
        except Exception as e:
            print(f"Error deleting memory ID {memory_id}: {e}")
            return False

    def clear_patient_memories(self, patient_id: int):
        """
        Deletes all memories for a given patient from Qdrant.
        """
        if not self.initialize():
            return False
        try:
            patient_filter = qmodels.Filter(
                must=[
                    qmodels.FieldCondition(
                        key="patient_id",
                        match=qmodels.MatchValue(value=patient_id)
                    )
                ]
            )
            self.client.delete(
                collection_name=self.collection_name,
                points_selector=patient_filter
            )
            return True
        except Exception as e:
            print(f"Error clearing memories for patient {patient_id}: {e}")
            return False

memory_service = MemoryService()
