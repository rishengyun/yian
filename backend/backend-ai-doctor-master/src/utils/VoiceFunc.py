import random
import os
import time
import base64
from typing import Optional, Union
from src.utils.Storage import storage

async def s3_voice_to_base64(s3_voice_path: Optional[str] = None) -> Optional[str]:
    """
    将S3中的语音文件转换为base64编码
    
    Args:
        s3_voice_path: S3中的语音文件路径
        
    Returns:
        str | None: base64编码的语音数据，如果输入为None则返回None
    """
    if s3_voice_path is None:
        return None
        
    try:
        # 从S3下载语音文件
        local_path = f"/tmp/{os.path.basename(s3_voice_path)}"
        await storage.download_file(s3_voice_path, local_path)
        
        # 读取文件并转换为base64
        with open(local_path, 'rb') as f:
            voice_content = f.read()
            voice_base64 = "data:;base64," + base64.b64encode(voice_content).decode('utf-8')
            
        # 清理临时文件
        os.remove(local_path)
        
        return voice_base64
        
    except Exception as e:
        print(f"Failed to convert voice to base64: {str(e)}")
        raise

def s3_voice_get_mime_type(s3_voice_path: str) -> str:
    """
    获取S3中的语音文件的MIME类型

    Args:
        s3_voice_path: S3中的语音文件路径

    Returns:
        str: 语音文件的MIME类型
    """
    # 获取文件扩展名
    file_extension = os.path.splitext(s3_voice_path)[1].lower()
    
    # 根据文件扩展名返回对应的MIME类型
    mime_types = {
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
        '.m4a': 'audio/mp4',
        '.aac': 'audio/aac',
        '.wma': 'audio/x-ms-wma',
        '.flac': 'audio/flac'
    }
    
    # 如果找到对应的MIME类型则返回，否则返回通用的audio类型
    return mime_types.get(file_extension, 'audio/octet-stream')

async def voice_base64_to_tmpfile(voice_base64: str, format: str) -> str:
    """
    将base64编码的语音数据转换为临时文件路径

    Args:
        voice_base64: base64编码的语音数据

    Returns:
        str: 临时文件路径
    """
    # 将base64编码的语音数据解码为二进制数据
    voice_data = base64.b64decode(voice_base64)
    # 生成时间戳
    timestamp = int(time.time())
    # 生成6位随机数
    random_num = random.randint(100000, 999999)
    # 组合文件名
    temp_file_name = f'/tmp/{timestamp}_{random_num}.{format}'
    # 创建临时文件并写入语音数据
    with open(temp_file_name, 'wb') as f:
        f.write(voice_data)
    return temp_file_name