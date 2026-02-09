import logging

from flask import request, jsonify, g

from app.api.diagnosis import diagnosis_bp
from app.models.consultation import Consultation
from app.utils.auth_utils import login_required, role_required

logger = logging.getLogger(__name__)

@diagnosis_bp.route('/result/get_score', methods=['GET'])
@login_required
def get_diagnosis_score():
    """获取健康状况分数"""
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
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 返回健康分数
        return jsonify({
            "consultation_id": consultation_id,
            "score": consultation.diagnosis_score
        }), 200
        
    except Exception as e:
        logger.error(f"获取健康状况分数失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/result/get_analysis', methods=['GET'])
@login_required
def get_symptom_analysis():
    """获取症状分析"""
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
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 返回症状分析
        return jsonify({
            "consultation_id": consultation_id,
            "symptom_analysis": consultation.symptom_analysis
        }), 200
        
    except Exception as e:
        logger.error(f"获取症状分析失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/result/get_medication_advice', methods=['GET'])
@login_required
def get_medication_advice():
    """获取用药建议"""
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
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 返回用药建议
        return jsonify({
            "consultation_id": consultation_id,
            "medication_advice": consultation.medication_advice
        }), 200
        
    except Exception as e:
        logger.error(f"获取用药建议失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/result/get_lifestyle_advice', methods=['GET'])
@login_required
def get_lifestyle_advice():
    """获取生活建议"""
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
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 返回生活建议
        return jsonify({
            "consultation_id": consultation_id,
            "lifestyle_advice": consultation.lifestyle_advice
        }), 200
        
    except Exception as e:
        logger.error(f"获取生活建议失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/result/get_health_tips', methods=['GET'])
@login_required
def get_health_tips():
    """获取健康提示"""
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
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 返回健康提示
        return jsonify({
            "consultation_id": consultation_id,
            "health_tips": consultation.health_tips
        }), 200
        
    except Exception as e:
        logger.error(f"获取健康提示失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500

@diagnosis_bp.route('/result/notify_child', methods=['POST'])
@login_required
@role_required(['elderly'])
def notify_child():
    """向子女发送诊断结论"""
    try:
        # 获取请求数据
        data = request.get_json()
        if not data or 'consultation_id' not in data:
            return jsonify({"error": "请提供问诊ID"}), 400
            
        consultation_id = data['consultation_id']
        
        # 获取问诊会话
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return jsonify({"error": "未找到问诊会话"}), 404
            
        # 检查权限
        if consultation.user_phone != g.user_phone:
            return jsonify({"error": "无权访问此问诊会话"}), 403
            
        # 检查问诊是否完成
        if consultation.status != "completed":
            return jsonify({"error": "问诊尚未完成"}), 400
            
        # 通知家庭成员
        success = Consultation.notify_family_members(consultation_id)
        
        if success:
            return jsonify({
                "message": "通知发送成功",
                "consultation_id": consultation_id
            }), 200
        else:
            return jsonify({
                "message": "通知发送失败，可能没有关联的子女账号",
                "consultation_id": consultation_id
            }), 400
        
    except Exception as e:
        logger.error(f"向子女发送诊断结论失败: {str(e)}")
        return jsonify({"error": "服务器错误"}), 500 