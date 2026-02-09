from fastapi import APIRouter
from typing import List, Optional
from pydantic import BaseModel
from src.utils.Bailian import bailian
from src.utils.Storage import storage
import uuid

# 定义请求体模型
class ImageConsultationRequest(BaseModel):
    image: str
    description: str
    symptoms: List[str]
    pain_level: int
    duration: str
    consultation_id: Optional[str] = None

router = APIRouter()

@router.post("/")
async def image_text_consultation(
    request: ImageConsultationRequest  # 使用请求体模型
):
    """
    新建图文问诊对话，或者在原有对话的基础上再添加图片和描述文本
    不返回具体的问诊结果，只是返回一个对话ID，后续可以通过这个ID来查询问诊结果
    """
    consultation = {}
    if request.consultation_id is None:
        consultation_id = str(uuid.uuid4())
        consultation["id"] = consultation_id
        consultation["type"] = "image"
        consultation["content"] = []
    else:
        consultation = await storage.get_consultation_by_id(request.consultation_id)
        consultation_id = request.consultation_id
        
    appended_content = {
        "s3_image_path": None,
        "description": request.description,
        "symptoms": request.symptoms,
        "pain_level": request.pain_level,
        "duration": request.duration,
    }
    appended_content["s3_image_path"] = await storage.upload_image(request.image)
    consultation["content"].append(appended_content)
    await storage.save_consultation(consultation)
    return {
        "consultation_id": consultation_id
    }

# 定义summary请求体模型
class ImageConsultationSummaryRequest(BaseModel):
    consultation_id: str

@router.post("/summary")
async def image_text_consultation_summary(
    request: ImageConsultationSummaryRequest
):
    """
    图文问诊的总结
    """
    consultation = await storage.get_consultation_by_id(request.consultation_id)
    if consultation is None:
        return {
            "error": "consultation not found"
        }
    if consultation["type"] != "image":
        return {
            "error": "consultation type is not 'image'"
        }
    if "summary" in consultation and consultation["summary"] is not None:
        return {
            "summary": consultation["summary"]
        }
    return await bailian.image_text_consultation_summary(consultation)