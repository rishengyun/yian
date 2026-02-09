from typing import Optional, List
from fastapi import Body
import httpx
from src.config import settings
from src.utils.ImageFunc import s3_image_to_base64
from src.utils.VoiceFunc import s3_voice_to_base64, voice_base64_to_tmpfile
from src.utils.Storage import storage
import json
from openai import OpenAI
import os
import soundfile as sf
import numpy as np
import base64
import uuid

class BailianAI:
    """阿里云百炼大模型调用类"""
    
    def __init__(self):
        """初始化百炼AI客户端"""
        self.base_url = settings.BASE_URL
        self.api_key = settings.API_KEY
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
    
    async def chat_text(self, messages: List[dict]) -> dict:
        """
        调用文本大模型（qwen-max）进行对话
        
        Args:
            messages: 对话历史记录列表，格式为[{"role": "user", "content": "xxx"}, ...]
            
        Returns:
            dict: 模型响应结果
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=self.headers,
                json={
                    "model": "qwen-max",
                    "messages": messages
                }
            )
            return response.json()
    
    async def process_audio(self, audio_content: bytes, need_audio_response: bool = False) -> dict:
        """
        处理音频输入（qwen-omni-turbo）
        
        Args:
            audio_content: 音频文件的二进制内容
            need_audio_response: 是否需要语音回复
            
        Returns:
            dict: 模型响应结果
        """
        model = "qwen-omni-turbo"
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}",
                headers=self.headers,
                files={
                    "file": ("audio.wav", audio_content),
                    "model": (None, model)
                }
            )
            return response.json()
    
    async def process_image(self, 
                          image_content: bytes, 
                          symptoms: Optional[List[str]] = None,
                          pain_level: Optional[int] = None,
                          duration: Optional[str] = None,
                          description: Optional[str] = None) -> dict:
        """
        处理图片输入（使用qwen-omni-turbo）
        
        Args:
            image_content: 图片文件的二进制内容
            symptoms: 症状列表
            pain_level: 疼痛程度（1-10）
            duration: 持续时间
            description: 症状描述
            
        Returns:
            dict: 模型响应结果
        """
        # 构建提示文本
        prompt = "请分析这张医疗图片。"
        if symptoms:
            prompt += f"\n症状：{', '.join(symptoms)}"
        if pain_level is not None:
            prompt += f"\n疼痛程度：{pain_level}/10"
        if duration:
            prompt += f"\n持续时间：{duration}"
        if description:
            prompt += f"\n具体描述：{description}"
            
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/images/generations",
                headers=self.headers,
                files={
                    "image": ("image.jpg", image_content),
                    "model": (None, "qwen-omni-turbo"),
                    "prompt": (None, prompt)
                }
            )
            return response.json()
    
    async def generate_audio(self, text: str) -> bytes:
        """
        生成语音（使用qwen-omni-turbo）
        
        Args:
            text: 要转换为语音的文本
            
        Returns:
            bytes: 生成的音频数据
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/audio/speech",
                headers=self.headers,
                json={
                    "model": "qwen-omni-turbo",
                    "input": text,
                    "voice": "default"
                }
            )
            return response.content
    
    async def generate_consultation_summary(self, conversation_history: List[dict]) -> str:
        """
        生成问诊总结（使用qwen-max）
        
        Args:
            conversation_history: 对话历史记录
            
        Returns:
            str: 问诊总结
        """
        prompt = "请根据以下对话内容，生成一份完整的问诊总结报告：\n\n"
        for msg in conversation_history:
            role = "患者" if msg["role"] == "user" else "AI医生"
            prompt += f"{role}：{msg['content']}\n"
            
        messages = [{"role": "user", "content": prompt}]
        response = await self.chat_text(messages)
        return response["choices"][0]["message"]["content"]

    async def image_text_consultation_summary(self, consultation: dict) -> dict:
        """
        生成图文问诊的总结报告
        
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
            dict: 包含总结内容的字典，格式为：
            {
                "summary": "总结文本"
            }
        """
        try:
            # 构建提示文本
            prompt = "请根据以下图文问诊记录生成诊断总结报告。\n\n"
            
            # 遍历所有内容记录
            for content in consultation["content"]:
                image_base64 = await s3_image_to_base64(content["s3_image_path"])
                
                # 添加症状信息
                symptoms_text = "、".join(content["symptoms"])
                prompt += f"患者症状：{symptoms_text}\n"
                prompt += f"疼痛程度：{content['pain_level']}/10\n"
                prompt += f"持续时间：{content['duration']}\n"
                prompt += f"具体描述：{content['description']}\n"
                prompt += f"图片中描述的是症状照片\n\n"
            
            # 添加总结要求
            prompt += """请提供：
    1. 整体病情总结
    2. 可能的疾病诊断
    3. 具体建议和注意事项"""
            
            # 使用 OpenAI SDK 调用 qwen-max 模型生成总结
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            completion = client.chat.completions.create(
                model="qwen-max",
                messages=[{
                    "role": "user",
                    "content": prompt
                }],
                stream=False
            )

            summary = completion.choices[0].message.content

            await storage.save_consultation_summary(consultation["id"], summary)

            return {
                "summary": summary
            }
            
        except Exception as e:
            print(f"Failed to generate consultation summary: {str(e)}")
            raise
    
    async def chat_text_image(self, messages: List[dict], image_base64: str) -> dict:
        """
        调用支持图文的大模型（qwen-omni-turbo）进行对话
        
        Args:
            messages: 对话历史记录列表
            image_base64: base64编码的图片数据（包含MIME类型前缀）
            
        Returns:
            dict: 模型响应结果
        """
        # 构建包含图片的消息内容
        image_message = {
            "role": "user",
            "content": [
                {
                    "type": "image_url",
                    "image_url": {"url": image_base64}
                },
                {
                    "type": "text",
                    "text": messages[0]["content"]  # 获取文本提示
                }
            ]
        }
        
        # 发送请求
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=self.headers,
                json={
                    "model": "qwen-omni-turbo",
                    "messages": [image_message],
                    "modalities": ["text"],  # 只需要文本输出
                    "stream": False  # 不使用流式输出
                }
            )
            return response.json()

    async def transcribe_voice(self, s3_voice_path: str) -> str:
        """
        将语音文件转换为文本
        
        Args:
            s3_voice_path: S3中的语音文件路径
            
        Returns:
            str: 转录的文本内容
        """
        try:
            voice_base64 = await s3_voice_to_base64(s3_voice_path)
                
            # 发送请求，使用qwen-omni-turbo模型进行语音转文字（使用openai sdk）
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url)
            completion = client.chat.completions.create(
                model="qwen-omni-turbo",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful assistant that transcribes audio."
                    },
                    {
                        "role": "user", 
                        "content": [
                            {
                                "type": "input_audio", 
                                "input_audio": {
                                    "data": voice_base64,
                                    "format": os.path.splitext(s3_voice_path)[1][1:]
                                    }
                            },
                            {
                                "type": "text",
                                "text": "请将以下语音转录为文本。只回复转录的文本，不要其他任何内容。"
                            }
                        ]
                    }
                ],
                modalities=["text"],
                stream=True,
                stream_options={"include_usage": True}
            )

            # 处理响应，将转录的文本拼接起来
            response = ""
            for chunk in completion:
                if chunk.choices and chunk.choices[0].delta.content:
                    response += chunk.choices[0].delta.content

            return response
            
        except Exception as e:
            print(f"Failed to transcribe voice: {str(e)}")
            raise
    async def voice_consultation_sofar(
        self, 
        consultation: dict,
        transcription: str,
        s3_voice_path: str,
        need_audio_response: bool
    ) -> tuple[str, str | None]:
        """
        Args:
            consultation: 问诊记录数据
            transcription: 当前语音的转录文本
            s3_voice_path: 当前语音的S3路径
            need_audio_response: 是否需要语音回复
            
        Returns:
            tuple: (医生回复文本, 医生回复语音的S3路径)
        """
        try:
            # 构建对话历史
            user_messages = {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": None
                    },
                    {
                        "type": "input_audio",
                        "input_audio": {
                            "data": await s3_voice_to_base64(s3_voice_path),
                            "format": os.path.splitext(s3_voice_path)[1][1:]
                        }
                    }
                ]
            }

            user_text = ""

            assistant_messages = {
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": None
                    }
                ]
            }

            assistant_text = ""

            for content in consultation.get("content", []):
                if "transcription" in content:
                    user_text += content["transcription"]
                if "doctor_response_text" in content:
                    assistant_text += content["doctor_response_text"]
            
            user_text += transcription

            user_messages["content"][0]["text"] = user_text
            assistant_messages["content"][0]["text"] = assistant_text
            
            # 发送请求
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url)
            completion = client.chat.completions.create(
                model="qwen-omni-turbo",
                messages=[user_messages, assistant_messages],
                modalities=["text"] if not need_audio_response else ["text", "audio"],
                audio={
                    "voice": "Cherry",
                    "format": "wav"
                },
                stream=True,
                stream_options={"include_usage": True}
            )
            # 处理响应
            doctor_response_text = ""
            doctor_response_voice_base64 = ""
            s3_doctor_response_voice_path = None
            for chunk in completion:
                if chunk.choices:
                    if hasattr(chunk.choices[0].delta, "audio"):
                        try:
                            doctor_response_voice_base64 += chunk.choices[0].delta.audio["data"]
                        except Exception as e:
                            doctor_response_text += chunk.choices[0].delta.audio["transcript"]

            if need_audio_response:
                wav_bytes = base64.b64decode(doctor_response_voice_base64)
                audio_np = np.frombuffer(wav_bytes, dtype=np.int16)
                # 生成随机文件名
                tmpfile_path = f"/tmp/{uuid.uuid4()}.wav"
                sf.write(tmpfile_path, audio_np, samplerate=24000)
                s3_doctor_response_voice_path = await storage.upload_voice(tmpfile_path)
                os.remove(tmpfile_path)
            return doctor_response_text, s3_doctor_response_voice_path
            
        except Exception as e:
            print(f"Failed to process voice consultation: {str(e)}")
            raise

    async def voice_consultation_summary(self, consultation: dict) -> dict:
        """
        生成语音问诊的总结报告
        
        Args:
            consultation: 问诊记录数据，格式为：
            {
                "id": "问诊ID",
                "type": "voice",
                "content": [
                    {
                        "s3_voice_path": "语音路径",
                        "transcription": "语音转写文本",
                        "doctor_response_text": "医生回复文本",
                        "s3_doctor_response_voice_path": "医生回复语音路径"
                    },
                    ...
                ]
            }
        
        Returns:
            dict: 包含总结内容的字典，格式为：
            {
                "summary": "总结文本"
            }
        """
        try:
            # 构建提示文本
            prompt = "请根据以下问诊对话记录生成一份诊断总结报告：\n\n"
            
            # 遍历所有对话内容
            for content in consultation["content"]:
                if "transcription" in content:
                    prompt += f"患者：{content['transcription']}\n"
                if "doctor_response_text" in content:
                    prompt += f"医生：{content['doctor_response_text']}\n"
            
            # 添加总结要求
            prompt += """\n请提供：
1. 整体病情描述
2. 主要症状总结
3. 医生建议和注意事项
4. 后续就医建议（如需要）"""
            
            # 使用 OpenAI SDK 调用 qwen-max 模型生成总结
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            completion = client.chat.completions.create(
                model="qwen-max",
                messages=[{
                    "role": "user",
                    "content": prompt
                }],
                stream=False
            )

            summary = completion.choices[0].message.content

            print(summary)

            # 保存总结到数据库
            await storage.save_consultation_summary(consultation["id"], summary)
            
            return {
                "summary": summary
            }
            
        except Exception as e:
            print(f"生成问诊总结失败: {str(e)}")
            raise
    
    async def video_consultation_sofar(self, consultation: dict, transcription: str, s3_voice_path: str, need_audio_response: bool) -> tuple[str, str | None, bool]:
        """
        根据问诊记录，回答当前的问诊

        Args:
            consultation: 问诊记录数据
            transcription: 当前语音的转录文本
            s3_voice_path: 当前语音的S3路径
            need_audio_response: 是否需要语音回复

        Returns:
            tuple: (医生回复文本, 医生回复语音的S3路径, if_need_shot_one_image)
        """
        try:
            # 构建对话历史
            system_prompt = """你是一位专业的AI医生。在回答患者问题时，如果你认为需要查看患者的照片才能做出更准确的诊断，
请在回复的最后一行明确提出：'建议拍照：是'。如果不需要照片，则在最后一行写：'建议拍照：否'。
请记住：只有当照片对诊断真正有帮助时才建议拍照。"""

            user_messages = {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": None
                    },
                    {
                        "type": "input_audio",
                        "input_audio": {
                            "data": await s3_voice_to_base64(s3_voice_path),
                            "format": os.path.splitext(s3_voice_path)[1][1:]
                        }
                    }
                ]
            }

            user_text = ""
            assistant_messages = {
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": None
                    }
                ]
            }
            assistant_text = ""

            # 整合历史对话内容
            for content in consultation.get("content", []):
                if "transcription" in content:
                    user_text += content["transcription"] + "\n"
                if "doctor_response_text" in content:
                    assistant_text += content["doctor_response_text"] + "\n"
            
            # 添加当前转录文本
            user_text += transcription

            user_messages["content"][0]["text"] = user_text
            assistant_messages["content"][0]["text"] = assistant_text

            # 使用 OpenAI SDK 调用模型
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            
            completion = client.chat.completions.create(
                model="qwen-omni-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    user_messages,
                    assistant_messages
                ],
                modalities=["text"] if not need_audio_response else ["text", "audio"],
                audio={
                    "voice": "Cherry",
                    "format": "wav"
                } if need_audio_response else None,
                stream=True,
                stream_options={"include_usage": True}
            )

            # 获取文本回复和音频数据
            doctor_response_text = ""
            audio_data = ""
            s3_doctor_response_voice_path = None

            for chunk in completion:
                if chunk.choices:
                    # 处理文本内容
                    if chunk.choices[0].delta.content:
                        doctor_response_text += chunk.choices[0].delta.content
                    # 处理音频内容
                    if hasattr(chunk.choices[0].delta, "audio"):
                        try:
                            audio_data += chunk.choices[0].delta.audio["data"]
                        except Exception as e:
                            # 如果获取音频数据失败，尝试获取转录文本
                            if chunk.choices[0].delta.audio.get("transcript"):
                                doctor_response_text += chunk.choices[0].delta.audio["transcript"]

            # 解析是否需要拍照
            if_need_shot_one_image = False
            response_lines = doctor_response_text.strip().split('\n')
            last_line = response_lines[-1].strip()
            if "建议拍照：是" in last_line:
                if_need_shot_one_image = True
                # 移除最后一行的建议拍照标记
                doctor_response_text = '\n'.join(response_lines[:-1])

            # 如果需要语音回复且有音频数据，处理音频
            if need_audio_response and audio_data:
                wav_bytes = base64.b64decode(audio_data)
                audio_np = np.frombuffer(wav_bytes, dtype=np.int16)
                
                # 生成临时文件并保存
                tmpfile_path = f"/tmp/{uuid.uuid4()}.wav"
                sf.write(tmpfile_path, audio_np, samplerate=24000)
                
                # 上传到S3并清理临时文件
                s3_doctor_response_voice_path = await storage.upload_voice(tmpfile_path)
                os.remove(tmpfile_path)

            return doctor_response_text, s3_doctor_response_voice_path, if_need_shot_one_image

        except Exception as e:
            print(f"处理视频问诊失败: {str(e)}")
            raise

    async def video_consultation_image(self, consultation: dict, image_base64: str, need_audio_response: bool = False) -> tuple[str, str | None, bool]:
        """
        处理视频问诊中的图片上传
        
        Args:
            consultation: 问诊记录数据
            image_base64: 图片的base64编码
            need_audio_response: 是否需要语音回复
            
        Returns:
            tuple: (医生回复文本, 医生回复语音的S3路径, if_need_shot_one_image)
        """
        try:
            # 构建提示文本
            system_prompt = """你是一位专业的AI医生。请分析这张医疗相关的图片，并给出专业的医学建议。
如果你认为还需要其他角度的照片才能做出更准确的诊断，请在回复的最后一行明确提出：'建议拍照：是'。如果不需要更多照片，则在最后一行写：'建议拍照：否'。"""

            prompt = "请分析这张医疗图片并给出专业建议。"

            # 使用 OpenAI SDK 调用模型
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            
            completion = client.chat.completions.create(
                model="qwen-omni-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {"url": image_base64}
                            },
                            {
                                "type": "text",
                                "text": prompt
                            }
                        ]
                    }
                ],
                modalities=["text"] if not need_audio_response else ["text", "audio"],
                audio={
                    "voice": "Cherry",
                    "format": "wav"
                } if need_audio_response else None,
                stream=True,
                stream_options={"include_usage": True}
            )

            # 获取文本回复和音频数据
            doctor_response_text = ""
            audio_data = ""
            s3_doctor_response_voice_path = None

            for chunk in completion:
                if chunk.choices:
                    # 处理文本内容
                    if chunk.choices[0].delta.content:
                        doctor_response_text += chunk.choices[0].delta.content
                    # 处理音频内容
                    if hasattr(chunk.choices[0].delta, "audio"):
                        try:
                            audio_data += chunk.choices[0].delta.audio["data"]
                        except Exception as e:
                            if chunk.choices[0].delta.audio.get("transcript"):
                                doctor_response_text += chunk.choices[0].delta.audio["transcript"]

            # 解析是否需要拍照
            if_need_shot_one_image = False
            response_lines = doctor_response_text.strip().split('\n')
            last_line = response_lines[-1].strip()
            if "建议拍照：是" in last_line:
                if_need_shot_one_image = True
                # 移除最后一行的建议拍照标记
                doctor_response_text = '\n'.join(response_lines[:-1])

            # 如果需要语音回复且有音频数据，处理音频
            if need_audio_response and audio_data:
                wav_bytes = base64.b64decode(audio_data)
                audio_np = np.frombuffer(wav_bytes, dtype=np.int16)
                
                # 生成临时文件并保存
                tmpfile_path = f"/tmp/{uuid.uuid4()}.wav"
                sf.write(tmpfile_path, audio_np, samplerate=24000)
                
                # 上传到S3并清理临时文件
                s3_doctor_response_voice_path = await storage.upload_voice(tmpfile_path)
                os.remove(tmpfile_path)

            return doctor_response_text, s3_doctor_response_voice_path, if_need_shot_one_image
            
        except Exception as e:
            print(f"处理视频问诊图片失败: {str(e)}")
            raise

    async def video_consultation_summary(self, consultation: dict) -> dict:
        """
        生成视频问诊的总结报告
        
        Args:
            consultation: 问诊记录数据
            
        Returns:
            dict: 包含总结内容的字典
        """
        try:
            # 构建提示文本
            prompt = "请根据以下视频问诊记录生成一份完整的诊断总结报告：\n\n"
            
            # 遍历所有对话内容
            for content in consultation["content"]:
                if "transcription" in content:
                    prompt += f"患者：{content['transcription']}\n"
                if "doctor_response_text" in content:
                    prompt += f"医生：{content['doctor_response_text']}\n"
                if "image_analysis" in content:
                    prompt += f"图片分析：{content['image_analysis']}\n"
            
            prompt += """\n请提供：
1. 患者主诉
2. 关键症状和体征
3. 初步诊断意见
4. 建议和注意事项
5. 后续就医建议（如需要）"""

            # 使用 OpenAI SDK 调用模型
            client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
            
            completion = client.chat.completions.create(
                model="qwen-max",
                messages=[{
                    "role": "user",
                    "content": prompt
                }],
                stream=False
            )

            summary = completion.choices[0].message.content
            
            # 保存总结到数据库
            await storage.save_consultation_summary(consultation["id"], summary)
            
            return {
                "summary": summary
            }
            
        except Exception as e:
            print(f"生成视频问诊总结失败: {str(e)}")
            raise

bailian = BailianAI()