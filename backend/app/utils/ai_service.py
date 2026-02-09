import random
import logging
import os
import random
from datetime import datetime

import requests

from app.config.settings import AI_API_BASE_URL, UPLOAD_FOLDER

logger = logging.getLogger(__name__)

class AIService:
    @staticmethod
    def process_image_consultation(image_path, symptoms, pain_level, duration, description=None, consultation_id=None):
        """
        处理图文问诊请求
        :param image_path: 图片路径（服务器上的物理路径）或base64编码字符串
        :param symptoms: 症状列表
        :param pain_level: 疼痛等级
        :param duration: 持续时间
        :param description: 描述文本
        :param consultation_id: 问诊ID (继续问诊时使用)
        :return: (consultation_id, timestamp)
        """
        try:
            # 确保路径使用操作系统接受的格式
            normalized_path = os.path.normpath(image_path)
            
            # 检查图片路径是否存在
            if not os.path.exists(normalized_path):
                logger.error(f"AI服务处理时图片路径无效: {normalized_path}")
                logger.error(f"尝试获取目录信息: {os.path.dirname(normalized_path)}")
                return None, None
                
            # 构建请求数据，只包含AI接口要求的字段
            # AI服务只接受图片路径，不接受base64图片数据
            payload = {
                "image": normalized_path,  # 使用规范化后的路径
                "symptoms": symptoms,
                "pain_level": pain_level,
                "duration": duration
            }
            
            if description:
                payload["description"] = description
                
            if consultation_id:
                payload["consultation_id"] = consultation_id
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/image"
            logger.info(f"发送图文问诊请求到: {api_url}")
            logger.info(f"请求数据包含字段: {list(payload.keys())}, 图片路径: {normalized_path}")
            
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回consultation_id: {result.get('consultation_id')}")
                return result.get("consultation_id"), result.get("timestamp")
            else:
                logger.error(f"AI服务请求失败: {response.status_code}, {response.text}")
                return None, None
                
        except Exception as e:
            logger.error(f"处理图文问诊请求出错: {str(e)}")
            return None, None
    
    @staticmethod
    def get_image_consultation_summary(consultation_id):
        """
        获取图文问诊总结
        :param consultation_id: 问诊ID
        :return: (text_response, consultation_id, timestamp)
        """
        try:
            # 构建请求数据，只包含API文档中规定的字段
            payload = {
                "consultation_id": consultation_id
            }
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/image/summary"
            logger.info(f"获取图文问诊总结请求到: {api_url}")
            logger.info(f"请求数据: {payload}")
            
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                # 检查响应格式是否包含summary字段
                if 'summary' in result:
                    logger.info(f"AI服务返回诊断总结，长度: {len(result.get('summary'))}")
                    # 使用直接返回的summary作为text_response
                    text_response = result.get('summary')
                    # 时间戳如果不存在则生成当前时间
                    timestamp = result.get('timestamp', datetime.now().isoformat())
                    return (
                        text_response,
                        consultation_id,  # 返回原始consultation_id
                        timestamp
                    )
                else:
                    logger.warning(f"AI服务响应格式不包含必要的'summary'字段: {result}")
                    return None, None, None
            else:
                logger.error(f"获取图文问诊总结失败: {response.status_code}, {response.text}")
                return None, None, None
                
        except Exception as e:
            logger.error(f"获取图文问诊总结出错: {str(e)}")
            return None, None, None
    
    @staticmethod
    def generate_diagnosis_result(symptoms, pain_level, duration, description=None):
        """
        生成诊断结果（模拟AI响应，实际应用中应该由AI服务提供）
        :param symptoms: 症状列表
        :param pain_level: 疼痛等级
        :param duration: 持续时间
        :param description: 描述文本
        :return: (summary, score, symptom_analysis, medication_advice, lifestyle_advice, health_tips)
        """
        # 根据疼痛等级和持续时间计算健康分数
        base_score = 100
        pain_deduction = pain_level * 5  # 疼痛等级越高扣分越多
        
        # 根据持续时间扣分
        duration_map = {
            "1天以内": 0,
            "1-3天": 5,
            "3-7天": 10,
            "1-2周": 15,
            "2-4周": 20,
            "超过1个月": 25
        }
        duration_deduction = duration_map.get(duration, 0)
        
        # 根据症状数量扣分
        symptom_deduction = len(symptoms) * 3
        
        # 计算最终分数
        score = base_score - pain_deduction - duration_deduction - symptom_deduction
        # 确保分数在 0-100 范围内
        score = max(0, min(100, score))
        
        # 根据分数生成诊断级别
        if score >= 80:
            level = "健康状况良好"
        elif score >= 60:
            level = "健康状况不佳"
        else:
            level = "健康状况危险"
        
        # 模拟生成诊断建议
        symptom_str = "、".join(symptoms)
        summary = f"您的主要症状为{symptom_str}，疼痛等级为{pain_level}级，持续时间为{duration}。"
        summary += f"经AI评估，您的健康状况为{level}，健康评分为{score}分。"
        
        # 生成详细分析（此处为模拟数据）
        symptom_analysis = f"您的症状{symptom_str}可能与以下疾病相关：...(具体分析)"
        
        # 生成用药建议
        medication_advice = "建议在医生指导下服用以下药物：...(具体建议)"
        
        # 生成生活建议
        lifestyle_advice = "建议您：保持充分休息，多喝水，注意饮食均衡，避免剧烈运动。"
        
        # 生成健康提示
        health_tips_list = [
            "请及时就医进行进一步检查",
            "保持良好心态有助于恢复",
            "明日需要复查血压",
            "增加饮水量",
            "注意保暖"
        ]
        health_tips = random.choice(health_tips_list)
        
        return summary, score, symptom_analysis, medication_advice, lifestyle_advice, health_tips
    
    @staticmethod
    def process_voice_consultation(audio_path, need_audio_response=False, consultation_id=None):
        """
        处理语音问诊
        :param audio_path: 语音文件路径
        :param need_audio_response: 是否需要语音回复
        :param consultation_id: 问诊ID（可选，用于继续问诊）
        :return: (response_text, response_voice, consultation_id)
        """
        logger.info(f"处理语音问诊，文件路径: {audio_path}")
        logger.info(f"UPLOAD_FOLDER路径: {UPLOAD_FOLDER}")
        
        try:
            # 文件路径处理 - 确保使用正确的绝对路径
            # 如果传入的是绝对路径
            if os.path.isabs(audio_path):
                audio_path_for_ai = audio_path
                logger.info(f"使用传入的绝对路径: {audio_path_for_ai}")
            else:
                # 如果传入的是相对路径，假设它是相对于UPLOAD_FOLDER的
                audio_path_for_ai = os.path.join(UPLOAD_FOLDER, audio_path)
                logger.info(f"构建绝对路径: {audio_path_for_ai}")
            
            # 检查文件是否存在，如果不存在，尝试在不同的位置查找
            if not os.path.exists(audio_path_for_ai):
                logger.warning(f"文件不存在: {audio_path_for_ai}")
                
                # 尝试在UPLOAD_FOLDER外面查找
                alternative_path = os.path.abspath(audio_path)
                logger.info(f"尝试替代路径: {alternative_path}")
                
                if os.path.exists(alternative_path):
                    logger.info(f"在替代路径找到文件: {alternative_path}")
                    audio_path_for_ai = alternative_path
                else:
                    # 尝试在项目根目录查找
                    root_path = os.path.dirname(UPLOAD_FOLDER)
                    third_try = os.path.join(root_path, audio_path)
                    logger.info(f"尝试第三种路径: {third_try}")
                    
                    if os.path.exists(third_try):
                        logger.info(f"在第三种路径找到文件: {third_try}")
                        audio_path_for_ai = third_try
                    else:
                        logger.error(f"找不到语音文件: {audio_path}")
                        logger.error(f"尝试路径1: {audio_path_for_ai}")
                        logger.error(f"尝试路径2: {alternative_path}")
                        logger.error(f"尝试路径3: {third_try}")
                        # 列出文件所在目录的文件
                        try:
                            possible_dir = os.path.dirname(audio_path_for_ai)
                            if os.path.exists(possible_dir):
                                logger.info(f"目录 {possible_dir} 中的文件: {os.listdir(possible_dir)}")
                        except Exception as dir_e:
                            logger.error(f"无法列出目录内容: {str(dir_e)}")
                        return None, None, None
            
            logger.info(f"最终使用的音频文件路径: {audio_path_for_ai}")
            
            # 严格按照AI接口要求构建请求数据
            payload = {}
            payload["voice"] = audio_path_for_ai  # 传递的是文件路径而非文件内容
            payload["need_audio_response"] = need_audio_response
            
            # 只有在确定是继续问诊时才添加consultation_id
            # 首次请求不要传递consultation_id，让AI服务创建新的会话
            if consultation_id and not consultation_id.startswith("temp_"):
                payload["consultation_id"] = consultation_id
                logger.info(f"继续已有会话: {consultation_id}")
            else:
                logger.info("创建新的会话")
                
            # 发送请求到AI服务 - 不添加认证和其他非必要信息
            api_url = f"{AI_API_BASE_URL}/api/v1/voice"
            logger.info(f"发送语音问诊请求到: {api_url}")
            logger.info(f"请求数据: {payload}")
            
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回语音问诊结果: {result}")
                
                # 根据更新后的API文档，处理返回结果
                text_response = result.get("response_text")
                audio_response = result.get("response_voice")  # 这里可能是文件路径
                consultation_id = result.get("consultation_id")
                
                return text_response, audio_response, consultation_id
            else:
                logger.error(f"AI服务请求失败: {response.status_code}, {response.text}")
                return None, None, None
                
        except Exception as e:
            logger.error(f"处理语音问诊请求出错: {str(e)}")
            # 返回模拟响应，实际环境应注释掉以下代码
            mock_text_response = "您好，我是AI医生助手。根据您的语音描述，我了解到您最近出现了头痛和轻微发热的症状。这可能是由于疲劳、压力过大或者轻微感冒引起的。建议您多休息，保持充足的水分摄入，并观察体温变化。如果症状持续或加重，请及时就医。"
            mock_consultation_id = "mock_consultation_123456"
            return mock_text_response, None, mock_consultation_id
            
    @staticmethod
    def get_voice_consultation_summary(consultation_id):
        """
        获取语音问诊总结
        :param consultation_id: 问诊ID
        :return: (summary_text, consultation_id)
        """
        try:
            # 直接使用consultation_id作为请求体，不添加任何额外字段或嵌套结构
            # 确保完全符合AI接口的要求
            payload = {
                "consultation_id": consultation_id
            }
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/voice/summary"
            logger.info(f"获取语音问诊总结请求到: {api_url}")
            logger.info(f"请求数据: {payload}")
            
            # 简化请求，只传递consultation_id，没有多余信息
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回语音问诊总结: {result}")
                
                # 根据更新后的API文档，处理返回结果
                summary_text = result.get("summary")
                
                return summary_text, consultation_id
            else:
                logger.error(f"获取语音问诊总结失败: {response.status_code}, {response.text}")
                return None, None
                
        except Exception as e:
            logger.error(f"获取语音问诊总结出错: {str(e)}")
            # 返回模拟响应，实际环境应注释掉以下代码
            mock_summary = "根据本次问诊的多次交流，您反映的主要症状包括偶发性头痛、轻微发热（体温37.5℃左右）和轻度疲劳感，症状持续3天。综合分析判断，您目前的健康状况评分为75分，属于轻度不适状态。建议您保持充分休息，多喝水，观察体温变化，如症状加重请及时就医。"
            return mock_summary, consultation_id
    
    @staticmethod
    def process_video_consultation(voice_path, need_audio_response=False, consultation_id=None):
        """
        处理视频问诊请求
        :param voice_path: 语音文件路径（服务器上的物理路径）
        :param need_audio_response: 是否需要语音回复
        :param consultation_id: 问诊ID (继续问诊时使用)
        :return: (text_response, audio_response, consultation_id)
        """
        logger.info(f"处理视频问诊，文件路径: {voice_path}")
        logger.info(f"UPLOAD_FOLDER路径: {UPLOAD_FOLDER}")
        
        try:
            # 文件路径处理 - 确保使用正确的绝对路径
            # 如果传入的是绝对路径
            if os.path.isabs(voice_path):
                voice_path_for_ai = voice_path
                logger.info(f"使用传入的绝对路径: {voice_path_for_ai}")
            else:
                # 如果传入的是相对路径，假设它是相对于UPLOAD_FOLDER的
                voice_path_for_ai = os.path.join(UPLOAD_FOLDER, voice_path)
                logger.info(f"构建绝对路径: {voice_path_for_ai}")
            
            # 检查文件是否存在，如果不存在，尝试在不同的位置查找
            if not os.path.exists(voice_path_for_ai):
                logger.warning(f"文件不存在: {voice_path_for_ai}")
                
                # 尝试在UPLOAD_FOLDER外面查找
                alternative_path = os.path.abspath(voice_path)
                logger.info(f"尝试替代路径: {alternative_path}")
                
                if os.path.exists(alternative_path):
                    logger.info(f"在替代路径找到文件: {alternative_path}")
                    voice_path_for_ai = alternative_path
                else:
                    # 尝试在项目根目录查找
                    root_path = os.path.dirname(UPLOAD_FOLDER)
                    third_try = os.path.join(root_path, voice_path)
                    logger.info(f"尝试第三种路径: {third_try}")
                    
                    if os.path.exists(third_try):
                        logger.info(f"在第三种路径找到文件: {third_try}")
                        voice_path_for_ai = third_try
                    else:
                        logger.error(f"找不到语音文件: {voice_path}")
                        return None, None, None
            
            logger.info(f"最终使用的音频文件路径: {voice_path_for_ai}")
                
            # 构建请求数据
            payload = {
                "voice": voice_path_for_ai,  # 这里传递的是文件路径而非文件内容
                "need_audio_response": need_audio_response
            }
            
            # 只有当consultation_id非空时才添加到请求中
            if consultation_id:
                payload["consultation_id"] = consultation_id
                logger.info(f"继续已有视频问诊会话: {consultation_id}")
            else:
                logger.info("创建新的视频问诊会话")
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/video"
            logger.info(f"发送视频问诊请求到: {api_url}")
            logger.info(f"请求数据: {payload}")
            
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回视频问诊结果: {result}")
                
                # 从响应中获取所需信息 - 确保使用API文档中的字段名
                text_response = result.get("text_response") or result.get("response_text")
                audio_response = result.get("audio_response") or result.get("response_voice")
                new_consultation_id = result.get("consultation_id")
                
                if not text_response:
                    logger.warning("AI服务返回结果中缺少text_response/response_text字段")
                if not new_consultation_id:
                    logger.warning("AI服务返回结果中缺少consultation_id字段")
                
                return text_response, audio_response, new_consultation_id
            else:
                logger.error(f"AI服务请求失败: {response.status_code}, {response.text}")
                return None, None, None
                
        except Exception as e:
            logger.error(f"处理视频问诊请求出错: {str(e)}")
            # 返回模拟响应，实际环境应注释掉以下代码
            mock_text_response = "您好，我是AI医生助手。请详细描述您的症状，我需要您拍摄一张相关部位的照片，以便我更好地评估您的情况。"
            mock_consultation_id = "mock_video_consultation_123456"
            return mock_text_response, None, mock_consultation_id
    
    @staticmethod
    def process_video_consultation_image(consultation_id, image_path, need_audio_response=False):
        """
        处理视频问诊中的图片
        :param consultation_id: 问诊ID
        :param image_path: 图片路径
        :param need_audio_response: 是否需要语音回复
        :return: (text_response, audio_response, need_more_image)
        """
        logger.info(f"处理视频问诊图片，consultation_id={consultation_id}, 图片路径: {image_path}")
        logger.info(f"UPLOAD_FOLDER路径: {UPLOAD_FOLDER}")
        
        try:
            # 文件路径处理 - 确保使用正确的绝对路径
            # 如果传入的是绝对路径
            if os.path.isabs(image_path):
                image_path_for_ai = image_path
                logger.info(f"使用传入的绝对路径: {image_path_for_ai}")
            else:
                # 如果传入的是相对路径，假设它是相对于UPLOAD_FOLDER的
                image_path_for_ai = os.path.join(UPLOAD_FOLDER, image_path)
                logger.info(f"构建绝对路径: {image_path_for_ai}")
            
            # 检查文件是否存在，如果不存在，尝试在不同的位置查找
            if not os.path.exists(image_path_for_ai):
                logger.warning(f"文件不存在: {image_path_for_ai}")
                
                # 尝试在UPLOAD_FOLDER外面查找
                alternative_path = os.path.abspath(image_path)
                logger.info(f"尝试替代路径: {alternative_path}")
                
                if os.path.exists(alternative_path):
                    logger.info(f"在替代路径找到文件: {alternative_path}")
                    image_path_for_ai = alternative_path
                else:
                    # 尝试在项目根目录查找
                    root_path = os.path.dirname(UPLOAD_FOLDER)
                    third_try = os.path.join(root_path, image_path)
                    logger.info(f"尝试第三种路径: {third_try}")
                    
                    if os.path.exists(third_try):
                        logger.info(f"在第三种路径找到文件: {third_try}")
                        image_path_for_ai = third_try
                    else:
                        logger.error(f"找不到图片文件: {image_path}")
                        return None, None, False
            
            logger.info(f"最终使用的图片文件路径: {image_path_for_ai}")
                
            # 构建请求数据
            payload = {
                "consultation_id": consultation_id,
                "image": image_path_for_ai,
                "need_audio_response": need_audio_response
            }
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/video/image"
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回视频问诊图片处理结果: {result}")
                
                # 从响应中获取所需信息 - 确保使用API文档中的字段名
                text_response = result.get("response_text")
                audio_response = result.get("response_voice")
                need_more_image = result.get("need_shot_one_image", False)
                
                if not text_response:
                    logger.warning("AI服务返回结果中缺少response_text字段")
                
                return text_response, audio_response, need_more_image
            else:
                logger.error(f"AI服务请求失败: {response.status_code}, {response.text}")
                return None, None, False
                
        except Exception as e:
            logger.error(f"处理视频问诊图片出错: {str(e)}")
            # 返回模拟响应，实际环境应注释掉以下代码
            mock_responses = [
                {
                    "text": "感谢您提供的图片。从图片上看，您的皮肤出现了轻微的红斑和皮疹。这可能是由过敏反应引起的。您是否有任何过敏史？或者最近是否接触了新的化妆品、食物或药物？",
                    "need_more": False
                },
                {
                    "text": "谢谢您的图片。我注意到照片中显示的关节区域有轻微肿胀。为了更准确地判断，我需要您再拍摄一张不同角度的照片，最好能清晰显示整个关节区域的状况。",
                    "need_more": True
                }
            ]
            
            # 随机选择一个模拟响应
            mock_response = random.choice(mock_responses)
            return mock_response["text"], None, mock_response["need_more"]
    
    @staticmethod
    def get_video_consultation_summary(consultation_id):
        """
        获取视频问诊总结
        :param consultation_id: 问诊ID
        :return: (summary_text, consultation_id)
        """
        try:
            # 构建请求数据
            payload = {
                "consultation_id": consultation_id
            }
            
            # 发送请求到AI服务
            api_url = f"{AI_API_BASE_URL}/api/v1/video/summary"
            logger.info(f"获取视频问诊总结请求到: {api_url}")
            logger.info(f"请求数据: {payload}")
            
            response = requests.post(
                api_url,
                json=payload
            )
            
            # 检查响应
            if response.status_code == 200:
                result = response.json()
                logger.info(f"AI服务返回视频问诊总结: {result}")
                
                # 从响应中获取所需信息
                summary_text = result.get("summary")
                
                return summary_text, consultation_id
            else:
                logger.error(f"获取视频问诊总结失败: {response.status_code}, {response.text}")
                return None, None
                
        except Exception as e:
            logger.error(f"获取视频问诊总结出错: {str(e)}")
            # 返回模拟响应，实际环境应注释掉以下代码
            mock_summary = "基于我们的视频问诊交流和您提供的图片，您目前的主要症状是右侧手腕关节轻微肿胀和疼痛，持续时间约3天，疼痛等级为中度（4/10）。根据您提供的信息和图片分析，您的症状很可能是轻度扭伤或劳损所致。健康评分为78分，属于轻度不适状态。建议：1. 局部冷敷，每次20分钟，每天3-4次；2. 适当休息，减少手腕活动；3. 必要时可服用非处方止痛药如布洛芬缓解疼痛；4. 如果症状在3-5天内无改善或加重，建议及时就医检查。"
            return mock_summary, consultation_id 