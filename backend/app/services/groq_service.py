import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

class GroqService:
    def __init__(self):
        self._client = None
        self.model = "openai/gpt-oss-120b"

    @property
    def client(self):
        if self._client is None:
            api_key = os.getenv("GROQ_API_KEY")
            if not api_key:
                raise ValueError("GROQ_API_KEY is not set.")
            self._client = Groq(api_key=api_key)
        return self._client

    def generate_interview_question(self, role: str, difficulty: str, context: str = "") -> str:
        """
        Generates a dynamic mock interview question.
        """
        prompt = f"""
        You are an expert technical interviewer for a {role} position.
        The difficulty level is {difficulty}.
        Context about the candidate/resume: {context}

        Ask ONE clear, challenging, and relevant interview question. Do not provide the answer.
        """
        
        chat_completion = self.client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are a professional hiring manager."},
                {"role": "user", "content": prompt}
            ],
            model=self.model,
            temperature=0.7,
            max_tokens=150,
        )
        return chat_completion.choices[0].message.content

    def evaluate_answer(self, question: str, answer: str) -> dict:
        """
        Evaluates a candidate's answer and provides feedback and a score out of 100.
        """
        prompt = f"""
        Question asked: {question}
        Candidate's Answer: {answer}

        Evaluate this answer. Return your evaluation strictly in the following JSON format:
        {{
            "score": <0-100>,
            "feedback": "<constructive feedback>",
            "ideal_answer_points": ["point 1", "point 2"]
        }}
        """

        chat_completion = self.client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are a strict but fair technical evaluator. Output only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            model=self.model,
            temperature=0.2,
            response_format={"type": "json_object"}
        )
        import json
        return json.loads(chat_completion.choices[0].message.content)

groq_service = GroqService()
