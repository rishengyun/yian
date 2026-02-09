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
from app.utils.file_utils import save_uploaded_file, is_valid_image

logger = logging.getLogger(__name__)

@diagnosis_bp.route('/image/upload', methods=['POST'])
@login_required
@role_required(['elderly'])
def upload_image():
    """上传身体部位图片"""
    try:
        # 检查请求类型
        is_json_request = request.is_json
        
        if is_json_request:
            # 处理JSON请求（基于base64的图片上传）
            data = request.get_json()
            if not data or 'image' not in data:
                return jsonify({"error": "未找到图片数据"}), 400
                
            base64_image = data['image']
            # 保存base64编码的图片
            image_path = save_uploaded_file(base64_image, type_folder="consultation_images", is_base64=True)
            if not image_path:
                return jsonify({"error": "图片保存失败"}), 500
                
            # 确保使用的是物理路径
            absolute_image_path = os.path.join(UPLOAD_FOLDER, image_path)
            logger.info(f"Base64图片已保存为文件: {absolute_image_path}")
        else:
            # 处理传统的文件上传请求
            if 'image' not in request.files:
                return jsonify({"error": "未找到图片文件"}), 400
                
            file = request.files['image']
            if not file or file.filename == '':
                return jsonify({"error": "无效的图片文件"}), 400
                
            # 检查文件类型
            if not is_valid_image(file):
                return jsonify({"error": "不支持的图片格式"}), 400
                
            # 保存图片文件
            image_path = save_uploaded_file(file, type_folder="consultation_images")
            if not image_path:
                return jsonify({"error": "图片保存失败"}), 500
        
        # 创建或更新问诊会话
        user_phone = g.user_phone
        consultation = Consultation.get_active_consultation(user_phone, "image")
        
        if not consultation:
            # 创建新的问诊会话
            consultation = Consultation(user_phone, "image")
        
        # 获取绝对路径，以便发送给AI服务
        if is_json_request:
            # 使用前面已经计算好的绝对路径
            logger.info(f"使用已保存的图片路径: {absolute_image_path}")
        else:
            # 处理传统文件上传的路径
            absolute_image_path = os.path.join(UPLOAD_FOLDER, image_path)
            logger.info(f"文件上传图片保存为: {absolute_image_path}")
        
        # 无论是base64还是文件上传，都保存为文件路径后传递给AI服务
        consultation.update_image_info(absolute_image_path)
        consultation.save()
        
        return jsonify({
            "message": "图片上传成功",
            "consultation_id": str(consultation._id),
            "image_path": absolute_image_path
        }), 200
        
    except Exception as e:
        logger.error(f"上传图片失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/image/select_symptoms', methods=['POST'])
@login_required
@role_required(['elderly'])
def select_symptoms():
    """选择常见症状"""
    try:
        # 检查请求数据
        data = request.get_json()
        if not data or 'symptoms' not in data or 'consultation_id' not in data:
            return jsonify({"error": "请提供症状和问诊ID"}), 400
            
        symptoms = data['symptoms']
        consultation_id = data['consultation_id']
        
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限
        if consultation.user_phone != g.user_phone:
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 更新症状
        consultation.symptoms = symptoms
        consultation.save()
        
        return jsonify({
            "message": "症状选择成功",
            "consultation_id": consultation_id,
            "symptoms": symptoms
        }), 200
        
    except Exception as e:
        logger.error(f"选择症状失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/image/set_pain_level', methods=['POST'])
@login_required
@role_required(['elderly'])
def set_pain_level():
    """设置疼痛程度"""
    try:
        # 检查请求数据
        data = request.get_json()
        if not data or 'pain_level' not in data or 'consultation_id' not in data:
            return jsonify({"error": "请提供疼痛程度和问诊ID"}), 400
            
        pain_level = data['pain_level']
        consultation_id = data['consultation_id']
        
        # 验证疼痛程度
        try:
            pain_level = int(pain_level)
            if pain_level < 0 or pain_level > 10:
                return jsonify({"error": "疼痛程度应在0-10之间"}), 400
        except:
            return jsonify({"error": "疼痛程度应为数字"}), 400
            
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限
        if consultation.user_phone != g.user_phone:
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 更新疼痛程度
        consultation.pain_level = pain_level
        consultation.save()
        
        return jsonify({
            "message": "疼痛程度设置成功",
            "consultation_id": consultation_id,
            "pain_level": pain_level
        }), 200
        
    except Exception as e:
        logger.error(f"设置疼痛程度失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/image/set_duration', methods=['POST'])
@login_required
@role_required(['elderly'])
def set_duration():
    """设置持续时间"""
    try:
        # 检查请求数据
        data = request.get_json()
        if not data or 'duration' not in data or 'consultation_id' not in data:
            return jsonify({"error": "请提供持续时间和问诊ID"}), 400
            
        duration = data['duration']
        consultation_id = data['consultation_id']
        
        # 有效的持续时间选项
        valid_durations = ["1天以内", "1-3天", "3-7天", "1-2周", "2-4周", "超过1个月"]
        if duration not in valid_durations:
            logger.warning(f"收到无效的持续时间: '{duration}'，有效选项为: {valid_durations}")
            return jsonify({"error": "无效的持续时间选项"}), 400
            
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限
        if consultation.user_phone != g.user_phone:
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 更新持续时间
        consultation.duration = duration
        consultation.save()
        
        return jsonify({
            "message": "持续时间设置成功",
            "consultation_id": consultation_id,
            "duration": duration
        }), 200
        
    except Exception as e:
        logger.error(f"设置持续时间失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/image/submit', methods=['POST'])
@login_required
@role_required(['elderly'])
def submit_image_consultation():
    """提交图文问诊"""
    try:
        # 检查请求数据
        data = request.get_json()
        if not data or 'consultation_id' not in data:
            return jsonify({"error": "请提供问诊ID"}), 400
            
        consultation_id = data['consultation_id']
        description = data.get('description', "")  # 可选描述
        
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限
        if consultation.user_phone != g.user_phone:
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 检查必要信息是否完整
        if not consultation.image_path:
            return jsonify({"error": "缺少身体部位图片"}), 400
            
        if not consultation.symptoms:
            return jsonify({"error": "缺少症状选择"}), 400
            
        if consultation.pain_level is None:
            return jsonify({"error": "缺少疼痛程度"}), 400
            
        if not consultation.duration:
            return jsonify({"error": "缺少持续时间"}), 400
            
        # 更新描述
        consultation.description = description
        consultation.status = "active"
        consultation.save()
        
        # 调用AI服务处理问诊
        ai_result_successful = False
        ai_consultation_id = None
        
        try:
            # 记录AI服务需要的数据
            logger.info(f"发送数据到AI服务: 图片路径={consultation.image_path}, 症状={consultation.symptoms}, 疼痛程度={consultation.pain_level}, 持续时间={consultation.duration}")
            
            # Windows环境下的路径处理
            normalized_path = os.path.normpath(consultation.image_path)
            logger.info(f"规范化后的路径: {normalized_path}")
            
            # 检查图片路径是否存在
            if not os.path.exists(normalized_path):
                logger.error(f"图片路径无效: {normalized_path}")
                # 检查文件权限
                try:
                    parent_dir = os.path.dirname(normalized_path)
                    logger.error(f"父目录: {parent_dir}, 是否存在: {os.path.exists(parent_dir)}")
                    if os.path.exists(parent_dir):
                        # 检查目录中的文件
                        files = os.listdir(parent_dir)
                        logger.error(f"目录中的文件: {files[:10] if len(files) > 10 else files}")
                except Exception as dir_error:
                    logger.error(f"检查目录失败: {str(dir_error)}")
                
                return jsonify({"error": "图片文件不存在或路径无效"}), 400
            
            # 使用规范化后的路径
            try:
                logger.info(f"开始调用AI服务处理图文问诊...")
                ai_consultation_id, timestamp = AIService.process_image_consultation(
                    normalized_path,
                    consultation.symptoms,
                    consultation.pain_level,
                    consultation.duration,
                    consultation.description
                )
                
                if ai_consultation_id:
                    # 更新AI返回的consultation_id
                    consultation.metadata["ai_consultation_id"] = ai_consultation_id
                    consultation.save()
                    ai_result_successful = True
                    
                    # 返回成功响应
                    logger.info(f"图文问诊成功提交到AI服务，获取到consultation_id: {ai_consultation_id}")
                    return jsonify({
                        "message": "问诊提交成功",
                        "consultation_id": str(consultation._id),
                        "ai_consultation_id": ai_consultation_id
                    }), 200
                else:
                    logger.error("AI服务未返回有效的consultation_id")
            except Exception as e:
                logger.error(f"调用AI服务处理问诊失败: {str(e)}")
                # 继续使用本地模拟数据
        except Exception as e:
            logger.error(f"处理图片路径时出错: {str(e)}")
            # 继续使用本地模拟数据
            
        # AI服务调用失败，使用本地模拟数据
        if not ai_result_successful:
            logger.warning("AI服务不可用或返回失败，使用本地模拟数据")
            # 生成诊断结果
            summary, score, symptom_analysis, medication_advice, lifestyle_advice, health_tips, mock_consultation_id, timestamp = (
                AIService.generate_diagnosis_result(
                    consultation.symptoms,
                    consultation.pain_level,
                    consultation.duration,
                    consultation.description
                )
            )
            
            # 保存模拟的consultation_id
            consultation.metadata["ai_consultation_id"] = mock_consultation_id
            
            # 完成问诊
            consultation.complete_consultation(
                summary, score, symptom_analysis, 
                medication_advice, lifestyle_advice, health_tips
            )
            consultation.save()
            
            # 创建历史记录
            history = DiagnosisHistory(
                user_phone=consultation.user_phone,
                diagnosis_type="text_image",
                symptoms=consultation.symptoms,
                diagnosis_result={
                    "consultation_id": str(consultation._id),  # 添加consultation_id以跟踪记录来源
                    "score": score,
                    "summary": summary,
                    "symptom_analysis": symptom_analysis,
                    "medication_advice": medication_advice,
                    "lifestyle_advice": lifestyle_advice,
                    "health_tips": health_tips
                },
                dialog_content=consultation.messages,
                summary=summary
            )
            history_id = history.save()
            
            # 记录日志
            logger.info(f"图文问诊历史记录已创建，ID: {history_id}")
            
            # 通知家庭成员
            Consultation.notify_family_members(consultation_id)
            
            # 返回成功响应
            return jsonify({
                "message": "问诊完成 (本地模拟)",
                "consultation_id": str(consultation._id),
                "ai_consultation_id": mock_consultation_id,
                "status": "completed",
                "result": {
                    "score": score,
                    "summary": summary,
                    "health_tips": health_tips
                }
            }), 200
            
    except Exception as e:
        logger.error(f"提交图文问诊失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/image/result', methods=['GET'])
@login_required
def get_image_consultation_result():
    """获取图文问诊结果"""
    try:
        # 获取请求参数
        consultation_id = request.args.get('consultation_id')
        if not consultation_id:
            return jsonify({"error": "请提供问诊ID"}), 400
            
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限 (子女也可以查看结果)
        if consultation.user_phone != g.user_phone and g.user_role != "child":
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 检查问诊是否完成
        if consultation.status != "completed":
            # 如果有AI服务返回的consultation_id，尝试获取结果
            ai_consultation_id = consultation.metadata.get("ai_consultation_id")
            if ai_consultation_id:
                try:
                    text_response, _, _ = AIService.get_image_consultation_summary(ai_consultation_id)
                    
                    if text_response:
                        logger.info(f"成功从AI服务获取问诊结果: {text_response[:50]}...")
                        # 使用AI返回的结果更新问诊
                        consultation.summary = text_response
                        
                        # 根据内容生成健康评分 - 这里简化处理，实际应该解析AI返回的内容
                        keywords = text_response.lower()
                        if "良好" in keywords or "正常" in keywords:
                            score = 85
                        elif "不佳" in keywords or "轻度" in keywords:
                            score = 70
                        elif "危险" in keywords or "严重" in keywords:
                            score = 55
                        else:
                            score = 75  # 默认评分
                        
                        consultation.diagnosis_score = score
                        consultation.status = "completed"
                        
                        # 提取可能的分析和建议
                        consultation.symptom_analysis = "详见AI问诊总结"
                        consultation.medication_advice = "详见AI问诊总结"
                        consultation.lifestyle_advice = "详见AI问诊总结"
                        
                        # 提取健康提示
                        health_tips_match = re.search(r"([注意事项|建议|提示][:：].*?)(?=\n\n|\n[^注意事项|建议|提示]|$)", text_response, re.DOTALL)
                        consultation.health_tips = health_tips_match.group(1) if health_tips_match else "请仔细阅读AI诊断报告中的建议"
                        
                        consultation.save()
                        
                        # 创建历史记录
                        history = DiagnosisHistory(
                            user_phone=consultation.user_phone,
                            diagnosis_type="text_image",
                            symptoms=consultation.symptoms,
                            diagnosis_result={
                                "consultation_id": str(consultation._id),  # 添加consultation_id以跟踪记录来源
                                "score": consultation.diagnosis_score,
                                "summary": consultation.summary,
                                "symptom_analysis": consultation.symptom_analysis,
                                "medication_advice": consultation.medication_advice,
                                "lifestyle_advice": consultation.lifestyle_advice,
                                "health_tips": consultation.health_tips
                            },
                            dialog_content=consultation.messages,
                            summary=consultation.summary
                        )
                        history_id = history.save()
                        
                        # 记录日志
                        logger.info(f"图文问诊历史记录已创建，ID: {history_id}")
                        
                        # 通知家庭成员
                        Consultation.notify_family_members(consultation_id)
                    else:
                        logger.warning(f"AI服务未返回问诊结果，可能仍在处理中: {ai_consultation_id}")
                        return jsonify({
                            "message": "问诊正在处理中",
                            "consultation_id": consultation_id,
                            "status": consultation.status
                        }), 200
                except Exception as e:
                    logger.error(f"从AI服务获取问诊结果失败: {str(e)}")
                    return jsonify({
                        "message": "问诊结果获取失败，请稍后再试",
                        "consultation_id": consultation_id,
                        "status": consultation.status,
                        "error": str(e)
                    }), 200
            else:
                return jsonify({
                    "message": "问诊尚未完成",
                    "consultation_id": consultation_id,
                    "status": consultation.status
                }), 200
        
        # 返回问诊结果
        return jsonify({
            "consultation_id": consultation_id,
            "status": consultation.status,
            "result": {
                "score": consultation.diagnosis_score,
                "summary": consultation.summary,
                "symptom_analysis": consultation.symptom_analysis,
                "medication_advice": consultation.medication_advice,
                "lifestyle_advice": consultation.lifestyle_advice,
                "health_tips": consultation.health_tips
            }
        }), 200
        
    except Exception as e:
        logger.error(f"获取图文问诊结果失败: {str(e)}")
        return jsonify({"error": "服务器错误", "message": str(e)}), 500 