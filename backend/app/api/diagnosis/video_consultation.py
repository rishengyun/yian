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

@diagnosis_bp.route('/video', methods=['POST'])
@login_required
@role_required(['elderly'])
def video_consultation():
    """
    视频问诊接口 - 处理语音输入
    """
    try:
        # 检查请求类型
        if request.content_type and request.content_type.startswith('multipart/form-data'):
            # 获取表单数据
            need_audio_response = request.form.get('need_audio_response', 'false').lower() == 'true'
            consultation_id = request.form.get('consultation_id')
            
            # 获取上传的语音文件
            if 'voice' not in request.files:
                return jsonify({"error": "未提供语音文件"}), 400
                
            voice_file = request.files['voice']
            if voice_file.filename == '':
                return jsonify({"error": "未选择语音文件"}), 400
                
            # 保存语音文件到服务器
            voice_path = save_uploaded_file(voice_file, 'voice')
            if not voice_path:
                return jsonify({"error": "保存语音文件失败"}), 500
        else:
            # 获取JSON数据
            data = request.get_json()
            if not data:
                return jsonify({"error": "无效的请求数据"}), 400
            
            voice_base64 = data.get('voice')
            need_audio_response = data.get('need_audio_response', False)
            consultation_id = data.get('consultation_id')
            
            if not voice_base64:
                return jsonify({"error": "未提供语音数据"}), 400
                
            # 检查是否是有效的base64音频数据
            if not is_valid_audio(voice_base64, is_base64=True):
                return jsonify({"error": "不支持的音频格式或无效的base64数据"}), 400
            
            # 保存base64编码的语音文件
            voice_path = save_uploaded_file(voice_base64, 'voice', is_base64=True)
            if not voice_path:
                return jsonify({"error": "保存语音文件失败"}), 500
            
        # 从g获取用户手机号
        user_phone = g.user_phone
        
        # 获取文件的绝对路径，传递给AI服务
        absolute_voice_path = os.path.join(UPLOAD_FOLDER, voice_path)
        
        # 调用AI服务 - 只有前端明确提供了consultation_id才传递
        text_response, audio_response, ai_consultation_id = AIService.process_video_consultation(
            absolute_voice_path, need_audio_response, consultation_id
        )
        
        if not text_response or not ai_consultation_id:
            return jsonify({"error": "AI服务处理失败"}), 500
        
        # 获取或创建本地会话记录，使用AI返回的consultation_id进行关联
        consultation = None
        
        # 查找是否已有与ai_consultation_id关联的本地会话
        consultation = Consultation.get_by_ai_id(ai_consultation_id)
        
        # 如果没有找到，创建新的会话记录
        if not consultation:
            consultation = Consultation(user_phone, 'video', 'active')
            consultation.metadata['ai_consultation_id'] = ai_consultation_id
            
        # 添加用户消息（存储相对路径）
        consultation.add_message('user', voice_path, 'voice')
        # 添加AI响应
        consultation.add_message('assistant', text_response, 'text')
        if audio_response:
            # 如果AI返回的是音频文件路径，保存相对路径
            if os.path.exists(audio_response):
                audio_path = os.path.relpath(audio_response, UPLOAD_FOLDER)
                consultation.add_message('assistant', audio_path, 'voice')
            else:
                # 可能是base64编码
                consultation.add_message('assistant', audio_response, 'voice')
            
        # 更新metadata
        need_image = text_response.find("请提供相关部位的图片") >= 0 or text_response.find("需要您拍摄") >= 0
        consultation.metadata['need_shot_one_image'] = need_image
        
        # 保存会话
        consultation.save()
        
        # 构建响应 - 使用AI返回的consultation_id而非本地ID
        response = {
            "text_response": text_response,
            "response_voice": audio_response,  # 使用response_voice字段
            "need_shot_one_image": need_image,
            "consultation_id": ai_consultation_id,  # 使用AI返回的ID
            "timestamp": consultation.updated_at.isoformat()
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"视频问诊处理失败: {str(e)}")
        return jsonify({"error": "服务器内部错误"}), 500
        
@diagnosis_bp.route('/video/image', methods=['POST'])
@login_required
@role_required(['elderly'])
def video_consultation_image():
    """
    视频问诊接口 - 处理图片输入
    """
    try:
        # 检查请求类型
        if request.content_type and request.content_type.startswith('multipart/form-data'):
            # 获取表单数据
            consultation_id = request.form.get('consultation_id')
            need_audio_response = request.form.get('need_audio_response', 'false').lower() == 'true'
            
            # 获取上传的图片文件
            if 'image' not in request.files:
                return jsonify({"error": "未提供图片文件"}), 400
                
            image_file = request.files['image']
            if image_file.filename == '':
                return jsonify({"error": "未选择图片文件"}), 400
                
            # 保存图片文件到服务器
            image_path = save_uploaded_file(image_file, 'image')
            if not image_path:
                return jsonify({"error": "保存图片文件失败"}), 500
        else:
            # 获取JSON数据
            data = request.get_json()
            if not data:
                return jsonify({"error": "无效的请求数据"}), 400
            
            consultation_id = data.get('consultation_id')
            image_base64 = data.get('image')
            need_audio_response = data.get('need_audio_response', False)
            
            if not consultation_id:
                return jsonify({"error": "未提供consultation_id"}), 400
                
            if not image_base64:
                return jsonify({"error": "未提供图片数据"}), 400
                
            # 修复base64数据 - 确保base64字符串长度是4的倍数
            if image_base64.startswith('data:image'):
                # 提取实际的base64内容
                header, base64_data = image_base64.split(',', 1)
                
                # 修复base64编码字符串长度问题
                padding = 4 - (len(base64_data) % 4) if len(base64_data) % 4 != 0 else 0
                fixed_base64_data = base64_data + ('=' * padding)
                
                # 重新组合完整的base64字符串
                image_base64 = f"{header},{fixed_base64_data}"
                
            logger.info(f"修复后的base64数据长度: {len(image_base64)}")
                
            # 保存base64编码的图片到文件
            image_path = save_uploaded_file(image_base64, 'image', is_base64=True)
            if not image_path:
                return jsonify({"error": "保存图片失败"}), 500
                
            # 获取文件的绝对路径，以便AI服务使用
            absolute_image_path = os.path.abspath(os.path.join(UPLOAD_FOLDER, image_path))
        
        # 查找本地会话 - 通过AI的consultation_id关联
        local_consultation = Consultation.get_by_ai_id(consultation_id)
        
        # 用户权限检查 - 如果有本地会话记录，检查权限
        if local_consultation:
            user_phone = g.user_phone
            if local_consultation.user_phone != user_phone:
                return jsonify({"error": "无权访问此问诊会话"}), 403
        
        # 调用AI服务处理图片 - 直接使用客户端提供的AI consultation_id
        text_response, audio_response, need_more_image = AIService.process_video_consultation_image(
            consultation_id, absolute_image_path, need_audio_response
        )
        
        if not text_response:
            return jsonify({"error": "AI服务处理失败"}), 500
            
        # 获取或创建本地会话记录
        if not local_consultation:
            user_phone = g.user_phone
            local_consultation = Consultation(user_phone, 'video', 'active')
            local_consultation.metadata['ai_consultation_id'] = consultation_id
            
        # 添加用户消息（存储相对路径）
        local_consultation.add_message('user', image_path, 'image')
        # 添加AI响应
        local_consultation.add_message('assistant', text_response, 'text')
        if audio_response:
            # 如果AI返回的是音频文件路径，保存相对路径
            if os.path.exists(audio_response):
                audio_path = os.path.relpath(audio_response, UPLOAD_FOLDER)
                local_consultation.add_message('assistant', audio_path, 'voice')
            else:
                # 可能是base64编码
                local_consultation.add_message('assistant', audio_response, 'voice')
            
        # 更新metadata
        local_consultation.metadata['need_shot_one_image'] = need_more_image
        
        # 保存会话
        local_consultation.save()
        
        # 构建响应 - 使用AI的consultation_id
        response = {
            "response_text": text_response,
            "response_voice": audio_response,
            "consultation_id": consultation_id,  # 使用AI的ID
            "need_shot_one_image": need_more_image
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"视频问诊处理图片失败: {str(e)}")
        return jsonify({"error": "服务器内部错误"}), 500
        
@diagnosis_bp.route('/video/summary', methods=['POST'])
@login_required
def video_consultation_summary():
    """
    获取视频问诊总结
    """
    try:
        # 获取请求数据
        data = request.get_json()
        if not data:
            return jsonify({"error": "无效的请求数据"}), 400
        
        consultation_id = data.get('consultation_id')
        if not consultation_id:
            return jsonify({"error": "未提供consultation_id"}), 400
            
        # 查找本地会话 - 通过AI的consultation_id关联
        local_consultation = Consultation.get_by_ai_id(consultation_id)
        
        # 用户权限检查 - 如果有本地会话记录，检查权限
        user_phone = g.user_phone
        user_role = g.user_role
        
        if local_consultation:
            if local_consultation.user_phone != user_phone and not Consultation.check_family_relationship(local_consultation.user_phone, user_phone):
                return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 调用AI服务获取总结 - 直接使用客户端提供的AI consultation_id
        summary, _ = AIService.get_video_consultation_summary(consultation_id)
        
        if not summary:
            return jsonify({"error": "获取问诊总结失败"}), 500
            
        # 如果有本地会话记录，保存总结并完成问诊
        if local_consultation:
            # 根据内容生成健康评分 - 这里简化处理，实际应该解析AI返回的内容
            keywords = summary.lower()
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
            health_tips_match = re.search(r"([注意事项|建议|提示][:：].*?)(?=\n\n|\n[^注意事项|建议|提示]|$)", summary, re.DOTALL)
            health_tips = health_tips_match.group(1) if health_tips_match else "请仔细阅读AI诊断报告中的建议"
            
            # 更新并完成本地问诊会话
            local_consultation.summary = summary
            local_consultation.diagnosis_score = score
            local_consultation.symptom_analysis = symptom_analysis
            local_consultation.medication_advice = medication_advice
            local_consultation.lifestyle_advice = lifestyle_advice
            local_consultation.health_tips = health_tips
            local_consultation.status = "completed"
            local_consultation.save()
            
            # 创建历史记录
            history = DiagnosisHistory(
                user_phone=local_consultation.user_phone,
                diagnosis_type="video",
                symptoms=local_consultation.symptoms if hasattr(local_consultation, 'symptoms') and local_consultation.symptoms else [],
                diagnosis_result={
                    "consultation_id": str(local_consultation._id),  # 添加consultation_id以跟踪记录来源
                    "score": score,
                    "summary": summary,
                    "symptom_analysis": symptom_analysis,
                    "medication_advice": medication_advice,
                    "lifestyle_advice": lifestyle_advice,
                    "health_tips": health_tips
                },
                dialog_content=local_consultation.messages,
                summary=summary
            )
            history_id = history.save()
            
            # 记录日志
            logger.info(f"视频问诊历史记录已创建，ID: {history_id}")
            
            # 通知家庭成员
            Consultation.notify_family_members(str(local_consultation._id))
            
            logger.info(f"视频问诊结果已保存到历史记录，ID: {history_id}")
        
        # 构建响应
        response = {
            "summary": summary
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"获取视频问诊总结失败: {str(e)}")
        return jsonify({"error": "服务器内部错误"}), 500 