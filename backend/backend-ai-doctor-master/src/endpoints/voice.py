from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any, Union, Optional
import uuid
from src.utils.Storage import storage
from src.utils.Bailian import bailian
from src.utils.VoiceFunc import s3_voice_to_base64

router = APIRouter()

class VoiceCnsultationRequest(BaseModel):
    voice: str
    need_audio_response: bool = False
    consultation_id: Optional[str] = None

@router.post("/")
async def voice_consultation(
    request: VoiceCnsultationRequest
):
    """
    新建音频问诊对话，或者在原有对话的基础上再继续上传音频
    返回当前的对话结果，如果需要音频，则同时返回音频，同时返回对话id
    """
    consultation = {}
    if request.consultation_id is None:
        consultation_id = str(uuid.uuid4())
        consultation["id"] = consultation_id
        consultation["type"] = "voice"
        consultation["content"] = []
    else:
        consultation = await storage.get_consultation_by_id(request.consultation_id)
        consultation_id = request.consultation_id
        
    appended_content = {
        "s3_voice_path": None
    }
    appended_content["s3_voice_path"] = await storage.upload_voice(request.voice)
    transcription = await bailian.transcribe_voice(appended_content["s3_voice_path"])
    appended_content["transcription"] = transcription
    doctor_response_text, s3_doctor_response_voice_path = await bailian.voice_consultation_sofar(consultation, transcription, appended_content["s3_voice_path"], request.need_audio_response)
    appended_content["doctor_response_text"] = doctor_response_text
    appended_content["s3_doctor_response_voice_path"] = s3_doctor_response_voice_path
    consultation["content"].append(appended_content)

    await storage.save_consultation(consultation)
    return {
        "response_text": doctor_response_text,
        "response_voice": await s3_voice_to_base64(s3_doctor_response_voice_path),
        "consultation_id": consultation_id
    }

class VoiceConsultationSummaryRequest(BaseModel):
    consultation_id: str

@router.post("/summary")
async def voice_consultation_summary(
    request: VoiceConsultationSummaryRequest
):
    """
    根据对话id，生成对话总结
    """
    consultation = await storage.get_consultation_by_id(request.consultation_id)
    if consultation is None:
        return {
            "error": "consultation not found"
        }
    if consultation["type"] != "voice":
        return {
            "error": "consultation type is not 'voice'"
        }
    if "summary" in consultation and consultation["summary"] is not None:
        return {
            "summary": consultation["summary"]
        }
    return await bailian.voice_consultation_summary(consultation)
