import httpx
from app.core.config import settings

class LLMService:
    def __init__(self):
        self.api_url = "https://api.groq.com/openai/v1/chat/completions"

    async def generate_response(
        self,
        query: str,
        patient_name: str,
        person_name: str = None,
        relationship: str = None,
        memories: list = None,
        emotion: str = None
    ) -> str:
        """
        Generates context-fused, emotion-adapted AI response.
        Falls back to rule-based generation if Groq API is missing or fails.
        """
        memories = memories or []
        
        # 1. Check if Groq key exists, if not fall back immediately
        if not settings.GROQ_API_KEY or settings.GROQ_API_KEY.strip() == "" or settings.GROQ_API_KEY == "your_groq_api_key_here":
            print("Groq API Key not set. Using local rule-based response generator.")
            return self.generate_fallback_response(query, patient_name, person_name, relationship, memories, emotion)

        # 2. Build Prompt Context
        memories_text = ""
        for i, m in enumerate(memories):
            memories_text += f"- {m['content']}\n"
        if not memories_text:
            memories_text = "- No specific memories found."

        system_prompt = (
            "You are a calm, supportive, and warm AI companion designed to assist a patient experiencing memory difficulties.\n"
            "Your goal is to answer their question using ONLY the provided facts and memories.\n"
            "CRITICAL RULES:\n"
            "1. NEVER invent details, dates, or memories. If information is not in the context, say naturally 'I don't have that information right now.'\n"
            "2. Keep responses short (1-2 sentences), using simple, clear words.\n"
            "3. Do not make medical diagnoses, medical claims, or treatment recommendations.\n"
            "4. Adapt your communication style based on the observed emotion cue:\n"
            "   - If 'confused-looking' or 'anxious-looking', start with a calming reassurance like 'You're okay.' or 'Everything is fine.' and keep sentences extremely short and comforting.\n"
            "   - If 'happy' or 'neutral', respond in a friendly, gentle tone.\n"
            "5. Do NOT refer to yourself as an AI or computer. Speak like a close, helpful companion."
        )

        context_prompt = (
            f"Patient Name: {patient_name}\n"
            f"Recognized Person in view: {person_name or 'None'} (Relationship to patient: {relationship or 'None'})\n"
            f"Observable Emotional Cue: {emotion or 'neutral'}\n"
            f"Relevant Personal Memories:\n{memories_text}\n\n"
            f"Patient Question: {query}"
        )

        # 3. Call Groq API
        headers = {
            "Authorization": f"Bearer {settings.GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": settings.GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": context_prompt}
            ],
            "temperature": 0.2,
            "max_tokens": 150
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(self.api_url, headers=headers, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    ai_text = data["choices"][0]["message"]["content"].strip()
                    return ai_text
                else:
                    print(f"Groq API returned error status {response.status_code}: {response.text}")
        except Exception as e:
            print(f"Error calling Groq API: {e}")

        # 4. Fallback if API fails
        print("Falling back to local rule-based response generator due to API error.")
        return self.generate_fallback_response(query, patient_name, person_name, relationship, memories, emotion)

    def generate_fallback_response(
        self,
        query: str,
        patient_name: str,
        person_name: str = None,
        relationship: str = None,
        memories: list = None,
        emotion: str = None
    ) -> str:
        """
        Local fallback rule-based response generator.
        Processes context parameters to build a natural, emotion-adapted assistance response.
        """
        memories = memories or []
        
        # Reassurance tone adaptation based on facial emotional cue
        reassurance = ""
        if emotion in ["confused-looking", "anxious-looking"]:
            reassurance = "You're okay. "

        query_lower = query.lower()
        
        # Check if they are asking "Who is this?" or about the person
        is_asking_person = any(w in query_lower for w in ["who", "person", "this", "she", "he", "daughter", "son"])
        
        if person_name and is_asking_person:
            response = f"{reassurance}This is {person_name}, your {relationship}."
            if memories:
                # Append first memory text if available
                first_mem = memories[0]["content"]
                response += f" {first_mem}"
            return response
            
        # Check if they are asking about recent events or reminders
        is_asking_reminders = any(w in query_lower for w in ["remind", "remember", "happen", "recent", "yesterday", "today", "what"])
        if is_asking_reminders and memories:
            mem_text = " ".join([m["content"] for m in memories[:2]])
            return f"{reassurance}{mem_text}"
            
        # If they mention a person name directly
        if person_name and person_name.lower() in query_lower:
            response = f"{reassurance}Yes, this is {person_name}, your {relationship}."
            if memories:
                response += f" {memories[0]['content']}"
            return response

        # General conversational greeting fallback
        if person_name:
            return f"{reassurance}This is {person_name}, your {relationship}. I'm here with you."
            
        return f"{reassurance}I'm here with you. How can I help you today?"

llm_service = LLMService()
