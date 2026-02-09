import json
import logging

from bson import json_util
from flask import request, jsonify

from app.api.history import history_bp
from app.models.history import DiagnosisHistory
from app.models.user import User, FamilyRelationship
from app.utils.auth import token_required

# 设置日志记录
logger = logging.getLogger(__name__)

# 处理MongoDB对象的JSON序列化
def parse_json(data):
    return json.loads(json_util.dumps(data))

@history_bp.route('/list', methods=['GET'])
@token_required
def get_history_list(current_user):
    """获取问诊记录列表"""
    user_phone = current_user.get('phone_number')
    limit = int(request.args.get('limit', 20))
    page = int(request.args.get('page', 1))
    skip = (page - 1) * limit
    elderly_phone = request.args.get('elderly_phone')  # 新增参数，用于子女选择要查看的老人
    
    try:
        user = User.find_by_phone(user_phone)
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        logger.info(f"用户 {user_phone} 请求历史记录，角色: {user.role}, 老人电话: {elderly_phone}")
        
        # 如果是子女角色且指定了老人的手机号
        if user.role == 'child' and elderly_phone:
            # 验证是否有权限查看这个老人的记录
            related_phones = FamilyRelationship.find_family_members(user_phone, user.role)
            if elderly_phone not in related_phones:
                logger.warning(f"用户 {user_phone} 无权查看老人 {elderly_phone} 的记录")
                return jsonify({
                    'code': 403,
                    'message': '无权查看该老人的记录',
                    'data': None
                })
            # 查询指定老人的历史记录
            records = DiagnosisHistory.get_history_list(elderly_phone, limit, skip)
            logger.info(f"查询老人 {elderly_phone} 的历史记录，找到 {len(records)} 条记录")
        else:
            # 其他情况，使用原有逻辑
            records = DiagnosisHistory.get_history_list(user_phone, limit, skip)
            logger.info(f"查询用户 {user_phone} 的历史记录，找到 {len(records)} 条记录")
            
        return jsonify({
            'code': 200,
            'message': '获取问诊记录成功',
            'data': parse_json(records)
        })
    except Exception as e:
        logger.error(f"获取问诊记录失败: {str(e)}", exc_info=True)
        return jsonify({
            'code': 500,
            'message': f'获取问诊记录失败: {str(e)}',
            'data': None
        })

@history_bp.route('/detail', methods=['GET'])
@token_required
def get_history_detail(current_user):
    """获取问诊详情"""
    user_phone = current_user.get('phone_number')
    history_id = request.args.get('id')
    
    if not history_id:
        return jsonify({
            'code': 400,
            'message': '缺少必要参数',
            'data': None
        })
    
    try:
        record = DiagnosisHistory.get_history_detail(history_id)
        
        # 检查记录是否存在
        if not record:
            return jsonify({
                'code': 404,
                'message': '记录不存在',
                'data': None
            })
        
        # 检查权限（只能查看自己或关联家庭成员的记录）
        user = User.find_by_phone(user_phone)
        if user and user.role == 'child':
            # 子女可以查看关联老人的记录
            related_phones = FamilyRelationship.find_family_members(user_phone, user.role)
            if record.get('user_phone') not in related_phones and record.get('user_phone') != user_phone:
                return jsonify({
                    'code': 403,
                    'message': '无权查看此记录',
                    'data': None
                })
        elif record.get('user_phone') != user_phone:
            # 老人只能查看自己的记录
            return jsonify({
                'code': 403,
                'message': '无权查看此记录',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '获取问诊详情成功',
            'data': parse_json(record)
        })
    except Exception as e:
        return jsonify({
            'code': 500,
            'message': f'获取问诊详情失败: {str(e)}',
            'data': None
        })

@history_bp.route('/summary', methods=['GET'])
@token_required
def get_history_summary(current_user):
    """获取AI诊断总结"""
    history_id = request.args.get('id')
    
    if not history_id:
        return jsonify({
            'code': 400,
            'message': '缺少必要参数',
            'data': None
        })
    
    try:
        summary = DiagnosisHistory.get_history_summary(history_id)
        if not summary:
            return jsonify({
                'code': 404,
                'message': '记录不存在或无总结内容',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '获取诊断总结成功',
            'data': summary
        })
    except Exception as e:
        return jsonify({
            'code': 500,
            'message': f'获取诊断总结失败: {str(e)}',
            'data': None
        })

@history_bp.route('/dialog', methods=['GET'])
@token_required
def get_history_dialog(current_user):
    """获取问诊对话详情"""
    history_id = request.args.get('id')
    
    if not history_id:
        return jsonify({
            'code': 400,
            'message': '缺少必要参数',
            'data': None
        })
    
    try:
        dialog = DiagnosisHistory.get_history_dialog(history_id)
        if not dialog:
            return jsonify({
                'code': 404,
                'message': '记录不存在或无对话内容',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '获取问诊对话成功',
            'data': dialog
        })
    except Exception as e:
        return jsonify({
            'code': 500,
            'message': f'获取问诊对话失败: {str(e)}',
            'data': None
        })

@history_bp.route('/sync', methods=['GET'])
@token_required
def sync_history(current_user):
    """同步历史记录给子女"""
    user_phone = current_user.get('phone_number')
    limit = int(request.args.get('limit', 20))
    elderly_phone = request.args.get('elderly_phone')  # 新增参数，用于子女选择要同步的老人
    
    # 验证用户角色
    user = User.find_by_phone(user_phone)
    if not user:
        logger.warning(f"用户 {user_phone} 不存在")
        return jsonify({
            'code': 404,
            'message': '用户不存在',
            'data': None
        })
    
    try:
        logger.info(f"用户 {user_phone} 请求同步历史记录，角色: {user.role}, 老人电话: {elderly_phone}")
        
        # 子女角色且指定了老人手机号
        if user.role == 'child' and elderly_phone:
            # 验证是否有权限查看这个老人的记录
            related_phones = FamilyRelationship.find_family_members(user_phone, user.role)
            if elderly_phone not in related_phones:
                logger.warning(f"用户 {user_phone} 无权查看老人 {elderly_phone} 的记录")
                return jsonify({
                    'code': 403,
                    'message': '无权查看该老人的记录',
                    'data': None
                })
            # 只同步指定老人的历史记录
            related_history = DiagnosisHistory.get_history_list(elderly_phone, limit)
            logger.info(f"同步老人 {elderly_phone} 的历史记录，找到 {len(related_history)} 条记录")
        else:
            # 获取相关的问诊历史记录（原有逻辑）
            related_history = DiagnosisHistory.get_related_history(user_phone, limit)
            logger.info(f"同步用户 {user_phone} 相关的历史记录，找到 {len(related_history)} 条记录")
        
        return jsonify({
            'code': 200,
            'message': '同步历史记录成功',
            'data': parse_json(related_history)
        })
    except Exception as e:
        logger.error(f"同步历史记录失败: {str(e)}", exc_info=True)
        return jsonify({
            'code': 500,
            'message': f'同步历史记录失败: {str(e)}',
            'data': None
        })

@history_bp.route('/related-elderly', methods=['GET'])
@token_required
def get_related_elderly(current_user):
    """获取子女关联的所有老人信息"""
    user_phone = current_user.get('phone_number')
    
    # 验证用户角色
    user = User.find_by_phone(user_phone)
    if not user:
        return jsonify({
            'code': 404,
            'message': '用户不存在',
            'data': None
        })
    
    if user.role != 'child':
        return jsonify({
            'code': 403,
            'message': '仅子女角色可查看关联老人',
            'data': None
        })
    
    try:
        elderly_list = DiagnosisHistory.get_related_elderly(user_phone)
        
        return jsonify({
            'code': 200,
            'message': '获取关联老人成功',
            'data': parse_json(elderly_list)
        })
    except Exception as e:
        return jsonify({
            'code': 500,
            'message': f'获取关联老人失败: {str(e)}',
            'data': None
        }) 