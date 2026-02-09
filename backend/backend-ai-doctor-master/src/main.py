from src.config import settings
from fastapi import APIRouter, FastAPI

# 导入各个模块的路由
from src.endpoints import image, video, voice

# 初始化FastAPI APP
app = FastAPI()

# 创建主路由
api_router = APIRouter(prefix="/api/v1")

# 注册子路由
api_router.include_router(image.router, prefix="/image", tags=["图文问诊"])
api_router.include_router(video.router, prefix="/video", tags=["视频问诊"])
api_router.include_router(voice.router, prefix="/voice", tags=["语音问诊"])

# 将主路由注册到应用
app.include_router(api_router)
