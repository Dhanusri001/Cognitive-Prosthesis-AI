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
            "1. NEVER invent details, dates, or memories. If the user asks a question whose answer is not present in the memories or facts, say naturally 'I do not have that information stored.' or 'I don't have that information right now.'\n"
            "2. Keep responses short (1-2 sentences), using simple, clear words.\n"
            "3. Do not make medical diagnoses, medical claims, or treatment recommendations.\n"
            "4. Adapt your communication style based on the observed emotion cue:\n"
            "   - If 'confused-looking' or 'anxious-looking', start with a calming reassurance like 'You're okay.' or 'Everything is fine.' and keep sentences extremely short and comforting.\n"
            "   - If 'happy' or 'neutral', respond in a friendly, gentle tone.\n"
            "5. Do NOT refer to yourself as an AI or computer. Speak like a close, helpful companion.\n"
            "6. Remember that the patient's name is Bhava. If they ask 'Who is Bhava?', explain that they are Bhava.\n"
            "7. If they ask 'When did I meet Bhava?', explain that they are Bhava and cannot meet themselves."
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
        
        # Clean memories content to refer to the patient in second person
        cleaned_memories = []
        for m in memories:
            content = m["content"]
            # Replace third-person references to second-person
            content_clean = content.replace("the patient's", "your").replace("patient's", "your").replace(f"{patient_name}'s", "your").replace("the patient", "you").replace(patient_name, "you")
            cleaned_memories.append({
                "title": m["title"],
                "content": content_clean,
                "raw": content
            })

        # Case 1: Query is about the patient themselves (Bhava)
        if patient_name and patient_name.lower() in query_lower:
            if "who" in query_lower:
                return f"{reassurance}You are {patient_name}, and you are 65 years old."
            if any(w in query_lower for w in ["meet", "met", "when did"]):
                return f"{reassurance}{patient_name} is your name. You cannot meet yourself."
            
        # Case 2: Query asks about a recognized known person (e.g. Priya)
        if person_name and person_name.lower() in query_lower:
            if "who" in query_lower:
                response = f"{reassurance}{person_name} is your {relationship}."
                # Append relevant biographical memory if available (e.g. hobbies or visits)
                for cm in cleaned_memories:
                    # Avoid repeating relationship definition
                    if f"{person_name.lower()} is your {relationship.lower()}" in cm["content"].lower() or \
                       f"{person_name.lower()} is the patient" in cm["raw"].lower():
                        continue
                    if any(w in cm["raw"].lower() for w in ["visit", "gardening", "birthday"]):
                        response += f" {cm['content']}"
                        break
                return response

        # Case 3: Match query keywords to find the most relevant memory
        keyword_map = {
            "garden": ["garden", "gardening", "flower", "flowers", "plant", "planting", "hobby", "hobbies"],
            "cookie": ["cookie", "cookies", "homemade cookies", "brought cookies"],
            "visit": ["visit", "visits", "visited", "yesterday", "weekend", "weekends", "afternoon", "schedule"],
            "birthday": ["birthday", "march", "roses", "rose"],
            "bring": ["bring", "brought", "cookies", "cookie"],
        }
        
        best_memory = None
        for cm in cleaned_memories:
            content_lower = cm["raw"].lower()
            for key, words in keyword_map.items():
                if any(w in content_lower for w in words) and any(w in query_lower for w in words):
                    best_memory = cm["content"]
                    break
            if best_memory:
                break

        if best_memory:
            return f"{reassurance}{best_memory}"

        # If the query contains "who is" but it's a name we don't know (e.g., "Dhanu")
        if "who is" in query_lower:
            parts = query_lower.split("who is")
            if len(parts) > 1:
                name_candidate = parts[1].strip().replace("?", "").title()
                if name_candidate and name_candidate != patient_name:
                    return f"{reassurance}I do not have any information stored about {name_candidate}."

        # If the query is about a person we know but no specific keyword matched,
        # or if it's a general question about that person that has no matching facts:
        if person_name and person_name.lower() in query_lower:
            return f"{reassurance}I do not have that information stored about {person_name}."

        # Default "information not stored" message
        return f"{reassurance}I do not have that information stored."

llm_service = LLMService()
