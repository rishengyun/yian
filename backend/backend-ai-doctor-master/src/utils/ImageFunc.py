import base64
from io import BytesIO
from src.utils.Storage import storage
import os
import tempfile

async def s3_image_to_base64(s3_path: str) -> str:
    """
    将S3中的图片转换为base64编码
    
    Args:
        s3_path: S3中的图片路径
        
    Returns:
        str: base64编码的图片数据
    """
    try:
        # 创建临时文件
        with tempfile.NamedTemporaryFile(delete=False) as temp_file:
            temp_path = temp_file.name
        
        # 从S3下载图片到临时文件
        await storage.download_file(s3_path, temp_path)
        
        # 读取临时文件并进行base64编码
        with open(temp_path, 'rb') as f:
            image_data = f.read()
            base64_data = base64.b64encode(image_data).decode('utf-8')
        
        # 删除临时文件
        os.unlink(temp_path)
        
        # 根据文件扩展名确定MIME类型
        mime_type = "image/jpeg"  # 默认MIME类型
        if s3_path.lower().endswith('.png'):
            mime_type = "image/png"
        elif s3_path.lower().endswith('.gif'):
            mime_type = "image/gif"
        
        # 返回完整的base64 URL
        return f"data:{mime_type};base64,{base64_data}"
        
    except Exception as e:
        raise Exception(f"Failed to convert S3 image to base64: {str(e)}")