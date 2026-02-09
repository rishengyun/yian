import boto3
from botocore.exceptions import ClientError
from botocore.config import Config
import os
from src.config import settings
from typing import Optional, BinaryIO
import logging
import json
import uuid

class S3Storage:
    """S3存储工具类，用于处理文件上传下载"""
    
    def __init__(self):
        """
        初始化存储客户端
        从settings中获取配置信息
        """
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=settings.S3_ACCESS_KEY,
            aws_secret_access_key=settings.S3_SECRET_KEY,
            endpoint_url=settings.S3_ENDPOINT,
            config=Config(signature_version='s3v4')  # 使用S3v4签名
        )
        self.bucket_name = settings.S3_BUCKET_NAME
        self.logger = logging.getLogger(__name__)

    async def upload_file(self, 
                         file_obj: BinaryIO, 
                         destination_path: str,
                         content_type: Optional[str] = None) -> str:
        """
        上传文件到S3存储
        
        Args:
            file_obj: 文件对象（二进制模式打开的文件或BytesIO对象）
            destination_path: S3中的目标路径
            content_type: 文件的MIME类型（可选）
            
        Returns:
            str: 文件在S3中的完整URL
            
        Raises:
            ClientError: 当上传失败时抛出
        """
        try:
            extra_args = {}
            if content_type:
                extra_args['ContentType'] = content_type
                
            self.s3_client.upload_fileobj(
                file_obj,
                self.bucket_name,
                destination_path,
                ExtraArgs=extra_args
            )
            
            return f"{settings.S3_ENDPOINT}/{destination_path}"
            
        except ClientError as e:
            self.logger.error(f"Failed to upload file to S3: {str(e)}")
            raise

    async def download_file(self, s3_path: str, local_path: str) -> bool:
        """
        从S3下载文件到本地
        
        Args:
            s3_path: S3中的文件路径
            local_path: 本地保存路径
            
        Returns:
            bool: 下载是否成功
            
        Raises:
            ClientError: 当下载失败时抛出
        """
        try:
            # 确保本地目录存在
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            
            self.s3_client.download_file(
                self.bucket_name,
                s3_path,
                local_path
            )
            return True
            
        except ClientError as e:
            self.logger.error(f"Failed to download file from S3: {str(e)}")
            raise

    async def delete_file(self, s3_path: str) -> bool:
        """
        删除S3中的文件
        
        Args:
            s3_path: S3中的文件路径
            
        Returns:
            bool: 删除是否成功
            
        Raises:
            ClientError: 当删除失败时抛出
        """
        try:
            self.s3_client.delete_object(
                Bucket=self.bucket_name,
                Key=s3_path
            )
            return True
            
        except ClientError as e:
            self.logger.error(f"Failed to delete file from S3: {str(e)}")
            raise

    def get_presigned_url(self, s3_path: str, expires_in: int = 3600) -> str:
        """
        获取文件的预签名URL
        
        Args:
            s3_path: S3中的文件路径
            expires_in: URL的有效期（秒），默认1小时
            
        Returns:
            str: 预签名URL
            
        Raises:
            ClientError: 当生成URL失败时抛出
        """
        try:
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': self.bucket_name,
                    'Key': s3_path
                },
                ExpiresIn=expires_in
            )
            return url
            
        except ClientError as e:
            self.logger.error(f"Failed to generate presigned URL: {str(e)}")
            raise

    async def get_consultation_by_id(self, consultation_id: str) -> dict:
        """
        根据ID获取问诊记录
        
        Args:
            consultation_id: 问诊记录ID
            
        Returns:
            dict: 问诊记录数据
            
        Raises:
            ClientError: 当获取失败时抛出
        """
        try:
            # 从S3下载JSON文件
            consultation_path = f"consultations/{consultation_id}.json"
            local_path = f"/tmp/{consultation_id}.json"
            
            await self.download_file(consultation_path, local_path)
            
            # 读取JSON内容
            with open(local_path, 'r', encoding='utf-8') as f:
                consultation_data = json.loads(f.read())
                
            # 清理临时文件
            os.remove(local_path)
            
            return consultation_data
            
        except ClientError as e:
            self.logger.error(f"Failed to get consultation by ID: {str(e)}")
            raise

    async def upload_image(self, image_path: str) -> str:
        """
        上传图片文件到S3存储
        
        Args:
            image_path: 本地图片文件路径
            
        Returns:
            str: 图片在S3中的路径
            
        Raises:
            ClientError: 当上传失败时抛出
            FileNotFoundError: 当本地文件不存在时抛出
        """
        try:
            # 生成唯一的文件名
            file_name = f"{uuid.uuid4()}{os.path.splitext(image_path)[1]}"
            destination_path = f"images/{file_name}"
            
            # 打开并上传文件
            with open(image_path, 'rb') as f:
                await self.upload_file(
                    f,
                    destination_path,
                    content_type=self._get_content_type(image_path)
                )
            
            return destination_path
            
        except ClientError as e:
            self.logger.error(f"Failed to upload image: {str(e)}")
            raise
        except FileNotFoundError:
            self.logger.error(f"Image file not found: {image_path}")
            raise

    def _get_content_type(self, file_path: str) -> str:
        """
        根据文件扩展名获取MIME类型
        
        Args:
            file_path: 文件路径
            
        Returns:
            str: MIME类型
        """
        ext = os.path.splitext(file_path)[1].lower()
        content_types = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.bmp': 'image/bmp',
            '.webp': 'image/webp'
        }
        return content_types.get(ext, 'application/octet-stream')

    async def save_consultation(self, consultation: dict) -> bool:
        """
        保存问诊记录到存储中
        
        Args:
            consultation: 问诊记录数据，格式为：
            {
                "id": "问诊ID",
                "type": "image",
                "content": [
                    {
                        "s3_image_path": "图片路径",
                        "description": "描述文本",
                        "symptoms": ["症状1", "症状2", "症状3"],
                        "pain_level": 疼痛等级,
                        "duration": "持续时间",
                    },
                    ...
                ]
            }
            
        Returns:
            bool: 保存是否成功
            
        Raises:
            ClientError: 当保存失败时抛出
        """
        try:
            # 构建保存路径
            consultation_path = f"consultations/{consultation['id']}.json"
            
            # 将字典转换为JSON字符串
            import json
            json_data = json.dumps(consultation, ensure_ascii=False).encode('utf-8')
            
            # 使用BytesIO作为文件对象
            from io import BytesIO
            file_obj = BytesIO(json_data)
            
            # 上传到存储
            await self.upload_file(
                file_obj,
                consultation_path,
                content_type='application/json'
            )
            
            return True
            
        except ClientError as e:
            self.logger.error(f"Failed to save consultation: {str(e)}")
            raise

    async def save_consultation_summary(self, consultation_id: str, summary: str) -> None:
        """
        保存问诊总结到consultation记录中
        
        Args:
            consultation_id: 问诊记录ID
            summary: 总结内容
            
        Raises:
            ClientError: 当保存失败时抛出
        """
        try:
            # 获取现有的consultation记录
            consultation = await self.get_consultation_by_id(consultation_id)
            
            # 更新summary字段
            consultation["summary"] = summary
            
            # 构建JSON文件路径
            consultation_path = f"consultations/{consultation_id}.json"
            local_path = f"/tmp/{consultation_id}.json"
            
            # 将更新后的数据写入临时文件
            with open(local_path, 'w', encoding='utf-8') as f:
                json.dump(consultation, f, ensure_ascii=False, indent=2)
            
            # 上传到S3
            with open(local_path, 'rb') as f:
                await self.upload_file(f, consultation_path)
            
            # 清理临时文件
            os.remove(local_path)
            
        except Exception as e:
            self.logger.error(f"Failed to save consultation summary: {str(e)}")
            raise

    def _get_audio_content_type(self, file_path: str) -> str:
        """
        根据音频文件扩展名获取MIME类型
        
        Args:
            file_path: 文件路径
            
        Returns:
            str: MIME类型
        """
        ext = os.path.splitext(file_path)[1].lower()
        content_types = {
            '.wav': 'audio/wav',
            '.mp3': 'audio/mpeg',
            '.ogg': 'audio/ogg',
            '.m4a': 'audio/mp4',
            '.aac': 'audio/aac',
            '.flac': 'audio/flac'
        }
        return content_types.get(ext, 'application/octet-stream')

    async def upload_voice(self, voice_path: str) -> str:
        """
        上传语音文件到S3存储
        
        Args:
            voice_path: 本地语音文件路径
            
        Returns:
            str: 语音文件在S3中的路径
            
        Raises:
            ClientError: 当上传失败时抛出
            FileNotFoundError: 当本地文件不存在时抛出
        """
        try:
            # 生成唯一的文件名，保留原始文件扩展名
            ext = os.path.splitext(voice_path)[1].lower()
            file_name = f"{uuid.uuid4()}{ext}"
            destination_path = f"voices/{file_name}"
            
            # 打开并上传文件
            with open(voice_path, 'rb') as f:
                await self.upload_file(
                    f,
                    destination_path,
                    content_type=self._get_audio_content_type(voice_path)
                )
            
            return destination_path
                
        except FileNotFoundError:
            self.logger.error(f"Voice file not found: {voice_path}")
            raise
        except Exception as e:
            self.logger.error(f"Failed to upload voice file: {str(e)}")
            raise
storage = S3Storage()