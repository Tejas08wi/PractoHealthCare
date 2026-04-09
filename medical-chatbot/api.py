from pathlib import Path
from typing import Dict, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from rapidocr_onnxruntime import RapidOCR

from chatbot.engine import generate_reply
from chatbot.llm import query_llm
from chatbot.memory import Memory


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    session_id: str


class PrescriptionSummaryRequest(BaseModel):
    prescription_text: Optional[str] = ""
    file_path: Optional[str] = None


ocr_engine = RapidOCR()


app = FastAPI(title="Medical Chatbot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sessions: Dict[str, Memory] = {}


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "medical-chatbot"}


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    message = request.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    session_id = request.session_id.strip() if request.session_id else "default"

    if session_id not in sessions:
        sessions[session_id] = Memory()

    reply = generate_reply(sessions[session_id], message)
    return ChatResponse(reply=reply, session_id=session_id)


def extract_text_from_file(file_path: str) -> str:
    if not file_path:
        return ""

    path = Path(file_path)
    if not path.exists() or not path.is_file():
        return ""

    suffix = path.suffix.lower()

    if suffix == ".pdf":
        try:
            reader = PdfReader(str(path))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n".join(pages).strip()
        except Exception:
            return ""

    if suffix in {".png", ".jpg", ".jpeg", ".bmp", ".tiff", ".webp"}:
        try:
            ocr_result, _ = ocr_engine(str(path))
            if not ocr_result:
                return ""
            lines = [item[1] for item in ocr_result if len(item) > 1 and item[1]]
            return "\n".join(lines).strip()
        except Exception:
            return ""

    return ""


def summarize_prescription_content(raw_text: str) -> str:
    text = (raw_text or "").strip()
    if not text:
        return "I could not read enough text from this prescription to summarize it."

    prompt = (
        "You are a clinical assistant. Summarize this prescription for a patient in simple terms.\n"
        "Return concise bullet points with these headings exactly:\n"
        "1) Medicines\n2) Dosage\n3) Schedule\n4) Precautions\n5) Follow-up\n"
        "If anything is unclear due to handwriting or OCR noise, explicitly say 'Unclear'.\n\n"
        f"Prescription text:\n{text[:6000]}"
    )

    response = query_llm(prompt)
    if isinstance(response, dict) and response.get("generated_text"):
        return response["generated_text"].strip()

    return (
        "Medicines: Unclear\n"
        "Dosage: Unclear\n"
        "Schedule: Unclear\n"
        "Precautions: Unclear\n"
        "Follow-up: Please consult your doctor for exact guidance."
    )


@app.post("/summarize-prescription")
def summarize_prescription(request: PrescriptionSummaryRequest):
    try:
        typed_text = (request.prescription_text or "").strip()
        ocr_text = extract_text_from_file(request.file_path) if request.file_path else ""
        merged_text = "\n\n".join(part for part in [typed_text, ocr_text] if part).strip()

        if not merged_text:
            raise HTTPException(status_code=400, detail="No prescription text found to summarize")

        summary = summarize_prescription_content(merged_text)
        return {
            "summary": summary,
            "ocrTextPreview": merged_text[:1200]
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Failed to summarize prescription: {error}")
