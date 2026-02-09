from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
import uuid
from src.utils.Storage import storage
from src.utils.Bailian import bailian
from src.utils.VoiceFunc import s3_voice_to_base64
from src.utils.ImageFunc import s3_image_to_base64

router = APIRouter()

class VideoConsultationRequest(BaseModel):
    voice: str
    need_audio_response: bool = True
    consultation_id: Optional[str] = None

@router.post("/")
async def video_consultation(
    request: VideoConsultationRequest
):
    """
    视频问诊
    """
    consultation = {}
    if request.consultation_id is None:
        consultation_id = str(uuid.uuid4())
        consultation["id"] = consultation_id
        consultation["type"] = "video"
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
    doctor_response_text, s3_doctor_response_voice_path, need_shot_one_image = await bailian.video_consultation_sofar(consultation, transcription, appended_content["s3_voice_path"], request.need_audio_response)
    appended_content["doctor_response_text"] = doctor_response_text
    appended_content["s3_doctor_response_voice_path"] = s3_doctor_response_voice_path
    consultation["content"].append(appended_content)

    await storage.save_consultation(consultation)
    return {
        "response_text": doctor_response_text,
        "response_voice": await s3_voice_to_base64(s3_doctor_response_voice_path),
        "need_shot_one_image": need_shot_one_image,
        "consultation_id": consultation_id
    }

class VideoConsultationImageRequest(BaseModel):
    """视频问诊图片上传请求"""
    consultation_id: str
    image: str  # 本地图片的地址
    need_audio_response: bool = True  # 是否需要语音回复

@router.post("/image")
async def video_consultation_image(
    request: VideoConsultationImageRequest
):
    """
    处理视频问诊中的图片上传
    上传图片并获取AI医生的分析结果
    """
    # 获取问诊记录
    consultation = await storage.get_consultation_by_id(request.consultation_id)
    if consultation is None:
        return {
            "error": "consultation not found"
        }
    if consultation["type"] != "video":
        return {
            "error": "consultation type is not 'video'"
        }
    
    # 上传图片到S3
    s3_image_path = await storage.upload_image(request.image)
    
    # 获取AI分析结果
    doctor_response_text, s3_doctor_response_voice_path, need_shot_one_image = await bailian.video_consultation_image(
        consultation,
        await s3_image_to_base64(s3_image_path),
        request.need_audio_response
    )
    

    consultation["content"].append({
        "s3_image_path": s3_image_path,
        "doctor_response_text": doctor_response_text,
        "s3_doctor_response_voice_path": s3_doctor_response_voice_path
    })
    
    await storage.save_consultation(consultation)
    
    return {
        "response_text": doctor_response_text,
        "response_voice": await s3_voice_to_base64(s3_doctor_response_voice_path) if s3_doctor_response_voice_path else None,
        "consultation_id": consultation["id"],
        "need_shot_one_image": need_shot_one_image
    }

class VideoConsultationSummaryRequest(BaseModel):
    """视频问诊总结请求"""
    consultation_id: str

@router.post("/summary")
async def video_consultation_summary(
    request: VideoConsultationSummaryRequest
):
    """
    根据问诊id，生成视频问诊的总结报告
    """
    # 获取问诊记录
    consultation = await storage.get_consultation_by_id(request.consultation_id)
    if consultation is None:
        return {
            "error": "consultation not found"
        }
    if consultation["type"] != "video":
        return {
            "error": "consultation type is not 'video'"
        }
    
    # 如果已经有总结，直接返回
    if "summary" in consultation and consultation["summary"] is not None:
        return {
            "summary": consultation["summary"]
        }
    
    # 生成新的总结
    return await bailian.video_consultation_summary(consultation)

