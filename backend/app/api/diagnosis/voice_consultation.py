import logging
import os
import re

from flask import request, jsonify, g

from app.api.diagnosis import diagnosis_bp
from app.config.settings import UPLOAD_FOLDER
from app.models.consultation import Consultation
from app.models.history import DiagnosisHistory
from app.utils.ai_service import AIService
from app.utils.auth_utils import login_required, role_required
from app.utils.file_utils import save_uploaded_file, is_valid_audio

logger = logging.getLogger(__name__)

@diagnosis_bp.route('/voice', methods=['POST'])
@login_required
@role_required(['elderly'])
def process_voice_consultation():
    """上传语音进行医疗问诊"""
    try:
        # 检查请求类型 - 处理JSON或form-data
        is_json = request.is_json

        if is_json:
            # 处理JSON数据 (base64编码的音频)
            data = request.get_json()
            if not data or 'audio' not in data:
                return jsonify({"error": "未找到音频数据"}), 400
            
            # 提取base64编码的音频
            audio_base64 = data.get('audio')
            need_audio_response = data.get('need_audio_response', False)
            consultation_id = data.get('consultation_id')
            
            # 检查是否是有效的base64音频数据
            if not is_valid_audio(audio_base64, is_base64=True):
                return jsonify({"error": "不支持的音频格式或无效的base64数据"}), 400
            
            # 保存base64编码的音频到文件
            logger.info(f"准备保存base64音频到文件，类型：voice_consultations")
            audio_path = save_uploaded_file(audio_base64, type_folder="voice_consultations", is_base64=True)
            logger.info(f"save_uploaded_file返回的路径: {audio_path}")
            
            if not audio_path:
                return jsonify({"error": "音频保存失败"}), 500
            
            # 获取绝对路径
            absolute_audio_path = os.path.join(UPLOAD_FOLDER, audio_path)
            logger.info(f"UPLOAD_FOLDER: {UPLOAD_FOLDER}")
            logger.info(f"拼接后的绝对路径: {absolute_audio_path}")
            logger.info(f"文件是否存在: {os.path.exists(absolute_audio_path)}")
            logger.info(f"Base64音频已保存为文件: {absolute_audio_path}")
        else:
            # 检查是否有文件上传 (form-data方式)
            if 'audio' not in request.files:
                return jsonify({"error": "未找到音频文件"}), 400
                
            file = request.files['audio']
            if not file or file.filename == '':
                return jsonify({"error": "无效的音频文件"}), 400
                
            # 检查文件类型
            if not is_valid_audio(file):
                return jsonify({"error": "不支持的音频格式"}), 400
            
            # 获取其他参数
            data = request.form
            # 确保转换为布尔值，而不是字符串
            need_audio_response = data.get('need_audio_response', 'false').lower() == 'true'
            consultation_id = data.get('consultation_id')
            
            # 保存音频文件
            audio_path = save_uploaded_file(file, type_folder="voice_consultations")
            if not audio_path:
                return jsonify({"error": "音频保存失败"}), 500
                
            # 获取绝对路径，以便发送给AI服务
            absolute_audio_path = os.path.join(UPLOAD_FOLDER, audio_path)
            logger.info(f"音频文件已保存: {absolute_audio_path}")
        
        # 获取用户手机号
        user_phone = g.user_phone
        
        # 本地会话管理
        local_consultation = None
        new_consultation = False
        
        if consultation_id:
            # 继续现有问诊
            local_consultation = Consultation.get_by_id(consultation_id)
            if local_consultation:
                # 检查权限
                if local_consultation.user_phone != user_phone:
                    return jsonify({"error": "无权访问此问诊会话"}), 403
            else:
                # 如果提供的consultation_id无效，则为安全起见创建新的会话
                # 但使用临时标识符，表示这是一个尚未与AI服务确认的会话
                logger.warning(f"无效的consultation_id: {consultation_id}，将创建新会话")
                local_consultation = Consultation(user_phone, "voice")
                local_consultation.save()
                consultation_id = f"temp_{str(local_consultation._id)}"
                new_consultation = True
        else:
            # 创建新的问诊会话
            local_consultation = Consultation(user_phone, "voice")
            local_consultation.save()
            consultation_id = f"temp_{str(local_consultation._id)}"
            new_consultation = True
        
        # 添加用户消息
        local_consultation.add_message(role="user", content=absolute_audio_path, message_type="audio")
        
        # 调用AI服务处理语音 - 这里传递文件路径给AI服务
        response_text, response_voice, ai_consultation_id = AIService.process_voice_consultation(
            audio_path=absolute_audio_path,
            need_audio_response=need_audio_response,
            consultation_id=consultation_id if not new_consultation else None
        )
        
        if response_text is None:
            return jsonify({"error": "AI服务处理失败"}), 500
            
        # 如果AI服务返回了新的consultation_id，保存到元数据中
        if ai_consultation_id:
            # 保存AI服务返回的ID到会话元数据
            logger.info(f"保存AI服务返回的consultation_id: {ai_consultation_id}")
            local_consultation.metadata["ai_consultation_id"] = ai_consultation_id
            
        # 添加AI回复消息
        local_consultation.add_message(role="assistant", content=response_text, message_type="text")
        if response_voice:
            # 注意：根据API文档，response_voice是base64编码的语音数据
            local_consultation.add_message(role="assistant", content=response_voice, message_type="audio_base64")
            
        # 更新问诊会话状态
        local_consultation.status = "active"
        local_consultation.save()
        
        # 创建响应
        response_data = {
            "response_text": response_text,
            "consultation_id": ai_consultation_id or str(local_consultation._id)
        }
        
        # 如果有语音回复，添加到响应中
        if response_voice:
            response_data["response_voice"] = response_voice  # base64编码的音频数据
            
        # 返回处理结果
        return jsonify(response_data), 200
        
    except Exception as e:
        logger.error(f"处理语音问诊失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500
        
@diagnosis_bp.route('/voice/summary', methods=['POST'])
@login_required
def get_voice_consultation_summary():
    """返回某一次问诊当前的总结"""
    try:
        # 检查请求数据
        data = request.get_json()
        if not data or 'consultation_id' not in data:
            return jsonify({"error": "请提供问诊ID"}), 400
            
        consultation_id = data['consultation_id']
        logger.info(f"尝试获取问诊总结，consultation_id={consultation_id}")
        
        # 首先尝试直接通过ID查找
        consultation = Consultation.get_by_id(consultation_id)
        
        # 如果找不到，尝试通过AI返回的ID查找
        if not consultation:
            logger.warning(f"通过ID '{consultation_id}' 未找到问诊会话，尝试通过AI ID查找")
            consultation = Consultation.get_by_ai_id(consultation_id)
            
        # 如果仍然找不到，尝试查找用户最近的活跃语音问诊会话
        if not consultation:
            logger.warning(f"通过AI ID '{consultation_id}' 未找到问诊会话，尝试查找最近活跃会话")
            user_phone = g.user_phone
            consultation = Consultation.get_active_consultation(user_phone, "voice")
            
            if consultation:
                logger.info(f"找到用户最近的活跃语音问诊会话，ID={consultation._id}")
            else:
                logger.warning(f"无法找到用户 {user_phone} 的活跃语音问诊会话，将直接使用提供的ID")
        
        # 确定要使用的ID
        # 即使找不到本地会话，也尝试使用提供的ID调用AI服务
        actual_id = consultation_id
        
        if consultation:
            # 检查权限（允许老人和关联的子女查看）
            user_phone = g.user_phone
            if consultation.user_phone != user_phone:
                # 检查是否是关联的子女
                is_related = Consultation.check_family_relationship(consultation.user_phone, user_phone)
                if not is_related:
                    return jsonify({"error": "无权访问此问诊会话"}), 403
            
            logger.info(f"找到问诊会话，ID={consultation._id}，类型={consultation.consultation_type}")
                    
            # 优先使用存储的AI ID（如果有）
            if 'ai_consultation_id' in consultation.metadata:
                actual_id = consultation.metadata['ai_consultation_id']
                logger.info(f"使用元数据中的AI ID: {actual_id}")
        else:
            logger.info(f"未找到本地会话，将直接使用提供的ID: {actual_id}")
            
        # 调用AI服务获取总结
        summary_text, returned_consultation_id = AIService.get_voice_consultation_summary(actual_id)
        
        if summary_text is None:
            logger.error("AI服务返回空总结")
            return jsonify({"error": "获取问诊总结失败"}), 500
            
        logger.info("成功获取问诊总结")
        
        # 如果找到了本地问诊记录，则更新信息并保存到历史记录
        if consultation:
            # 根据内容生成健康评分 - 简化处理，实际应该解析AI返回的内容
            keywords = summary_text.lower()
            if "良好" in keywords or "正常" in keywords:
                score = 85
            elif "不佳" in keywords or "轻度" in keywords:
                score = 70
            elif "危险" in keywords or "严重" in keywords:
                score = 55
            else:
                score = 75  # 默认评分
                
            # 提取可能的分析和建议
            symptom_analysis = "详见AI问诊总结"
            medication_advice = "详见AI问诊总结"
            lifestyle_advice = "详见AI问诊总结"
            
            # 提取健康提示
            health_tips_match = re.search(r"([注意事项|建议|提示][:：].*?)(?=\n\n|\n[^注意事项|建议|提示]|$)", summary_text, re.DOTALL)
            health_tips = health_tips_match.group(1) if health_tips_match else "请仔细阅读AI诊断报告中的建议"
            
            # 更新并完成本地问诊会话
            consultation.summary = summary_text
            consultation.diagnosis_score = score
            consultation.symptom_analysis = symptom_analysis
            consultation.medication_advice = medication_advice
            consultation.lifestyle_advice = lifestyle_advice
            consultation.health_tips = health_tips
            consultation.status = "completed"
            consultation.save()
            
            # 创建历史记录
            history = DiagnosisHistory(
                user_phone=consultation.user_phone,
                diagnosis_type="voice",
                symptoms=consultation.symptoms if hasattr(consultation, 'symptoms') and consultation.symptoms else [],
                diagnosis_result={
                    "consultation_id": str(consultation._id),  # 添加consultation_id以跟踪记录来源
                    "score": score,
                    "summary": summary_text,
                    "symptom_analysis": symptom_analysis,
                    "medication_advice": medication_advice,
                    "lifestyle_advice": lifestyle_advice,
                    "health_tips": health_tips
                },
                dialog_content=consultation.messages,
                summary=summary_text
            )
            history_id = history.save()
            
            # 记录日志
            logger.info(f"语音问诊历史记录已创建，ID: {history_id}")
            
            # 通知家庭成员
            Consultation.notify_family_members(str(consultation._id))
            
            logger.info(f"语音问诊结果已保存到历史记录，ID: {history_id}")
        
        # 返回总结结果
        return jsonify({
            "summary": summary_text
        }), 200
        
    except Exception as e:
        logger.error(f"获取语音问诊总结失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500 