import logging
from datetime import datetime

from flask import request, jsonify

from app.api.user import user_bp
from app.models.user import User, FamilyRelationship, family_relationships_collection, users_collection
from app.utils.auth import token_required
from app.utils.auth_utils import hash_password, verify_password, validate_phone_number, check_password_strength

logger = logging.getLogger(__name__)

# 修改处理图片保存的函数
def save_avatar_image(base64_image, user_phone):
    """
    保存用户头像图片到数据库
    直接返回base64编码的图片数据，不再保存到文件系统
    """
    try:
        # 确保base64格式正确
        if ',' in base64_image:
            # 分离header和实际的base64内容
            header, base64_data = base64_image.split(',', 1)
        else:
            # 如果没有header，直接使用提供的数据
            base64_data = base64_image
            
        # 返回完整的base64图片数据供前端使用
        return base64_image
    except Exception as e:
        logger.error(f"处理头像数据失败: {str(e)}")
        return None

@user_bp.route('/profile/get', methods=['GET'])
@token_required
def get_profile(current_user):
    """
    获取个人资料API
    
    返回：
    {
        "code": 200,
        "message": "获取个人资料成功",
        "data": {
            "phone_number": "手机号",
            "name": "姓名",
            "avatar": "头像Base64数据",
            "gender": "性别",
            "birthday": "生日",
            "role": "角色"
        }
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        
        # 直接从数据库获取用户数据，以确保获取完整的头像数据
        user_data = users_collection.find_one({"phone_number": user_phone})
        
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        # 构建返回的用户信息
        response_data = {
            'phone_number': user_data.get('phone_number'),
            'name': user_data.get('name'),
            'avatar': user_data.get('avatar'),  # 直接返回数据库中的base64数据
            'gender': user_data.get('gender'),
            'birthday': user_data.get('birthday'),
            'role': user_data.get('role')
        }
        
        return jsonify({
            'code': 200,
            'message': '获取个人资料成功',
            'data': response_data
        })
    except Exception as e:
        logger.error(f"获取个人资料失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'获取个人资料失败: {str(e)}',
            'data': None
        })

@user_bp.route('/profile/update', methods=['POST'])
@token_required
def update_profile(current_user):
    """
    更新个人资料API
    
    请求Body:
    {
        "name": "姓名",
        "gender": "性别(male/female)",
        "birthday": "生日(YYYY-MM-DD)"
    }
    
    返回:
    {
        "code": 200,
        "message": "更新个人资料成功",
        "data": {更新后的用户数据}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        
        # 获取现有用户数据
        user_data = users_collection.find_one({"phone_number": user_phone})
        
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        update_fields = {}
        
        # 更新资料
        if 'name' in data and data['name']:
            update_fields["name"] = data['name']
        
        if 'gender' in data and data['gender'] in ['male', 'female']:
            update_fields["gender"] = data['gender']
        
        if 'birthday' in data and data['birthday']:
            update_fields["birthday"] = data['birthday']
        
        # 添加更新时间
        update_fields["updated_at"] = datetime.utcnow()
        
        # 保存到数据库
        if update_fields:
            update_result = users_collection.update_one(
                {"phone_number": user_phone},
                {"$set": update_fields}
            )
            
            if update_result.modified_count == 0:
                return jsonify({
                    'code': 400,
                    'message': '更新个人资料失败',
                    'data': None
                })
        
        # 获取更新后的用户数据
        updated_user = users_collection.find_one({"phone_number": user_phone})
        
        # 返回更新后的用户信息
        response_data = {
            'phone_number': updated_user.get('phone_number'),
            'name': updated_user.get('name'),
            'avatar': updated_user.get('avatar'),
            'gender': updated_user.get('gender'),
            'birthday': updated_user.get('birthday'),
            'role': updated_user.get('role')
        }
        
        return jsonify({
            'code': 200,
            'message': '更新个人资料成功',
            'data': response_data
        })
    except Exception as e:
        logger.error(f"更新个人资料失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'更新个人资料失败: {str(e)}',
            'data': None
        })

@user_bp.route('/avatar/upload', methods=['POST'])
@token_required
def upload_avatar(current_user):
    """
    上传头像API - 修改为直接存储base64数据到数据库
    
    请求Body:
    {
        "avatar": "头像Base64编码"
    }
    
    返回:
    {
        "code": 200,
        "message": "上传头像成功",
        "data": {"avatar_url": "base64数据"}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        avatar_base64 = data.get('avatar')
        
        if not avatar_base64:
            return jsonify({
                'code': 400,
                'message': '缺少头像数据',
                'data': None
            })
        
        # 直接保存base64数据
        avatar_data = save_avatar_image(avatar_base64, user_phone)
        
        if not avatar_data:
            return jsonify({
                'code': 500,
                'message': '头像处理失败',
                'data': None
            })
        
        # 更新用户头像字段为base64数据
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$set": {
                "avatar": avatar_data,
                "updated_at": datetime.utcnow()
            }}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '更新头像失败',
                'data': None
            })
        
        # 同时更新User对象
        user.avatar = avatar_data
        
        return jsonify({
            'code': 200,
            'message': '上传头像成功',
            'data': {'avatar_data': avatar_data[:30] + '...(省略)'}  # 只返回一部分数据作为确认
        })
    except Exception as e:
        logger.error(f"上传头像失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'上传头像失败: {str(e)}',
            'data': None
        })

@user_bp.route('/family/list', methods=['GET'])
@token_required
def list_family_members(current_user):
    """
    获取家庭成员列表API
    
    返回:
    {
        "code": 200,
        "message": "获取家庭成员成功",
        "data": [
            {
                "phone_number": "手机号",
                "name": "姓名",
                "avatar": "头像Base64数据",
                "role": "角色"
            }
        ]
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user_data = users_collection.find_one({"phone_number": user_phone})
        
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        user_role = user_data.get('role')
        
        # 获取关联的家庭成员手机号
        family_phones = FamilyRelationship.find_family_members(user_phone, user_role)
        
        # 获取家庭成员详细信息
        family_members = []
        for phone in family_phones:
            member_data = users_collection.find_one({"phone_number": phone})
            if member_data:
                # 为了减少数据传输量，可以选择不返回完整的头像数据
                avatar = member_data.get('avatar')
                # 如果头像数据太大，可以只返回一个标记，前端需要时再单独请求
                avatar_indicator = avatar[:30] + "...(省略)" if avatar and len(avatar) > 30 else avatar
                
                family_members.append({
                    'phone_number': member_data.get('phone_number'),
                    'name': member_data.get('name'),
                    'avatar_indicator': avatar_indicator,  # 只返回头像指示符
                    'has_avatar': bool(avatar),  # 指示是否有头像
                    'role': member_data.get('role')
                })
        
        return jsonify({
            'code': 200,
            'message': '获取家庭成员成功',
            'data': family_members
        })
    except Exception as e:
        logger.error(f"获取家庭成员失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'获取家庭成员失败: {str(e)}',
            'data': None
        })

@user_bp.route('/family/add', methods=['POST'])
@token_required
def add_family_member(current_user):
    """
    添加家庭成员API
    
    请求Body:
    {
        "phone_number": "家庭成员手机号"
    }
    
    返回:
    {
        "code": 200,
        "message": "添加家庭成员成功",
        "data": {"member_phone": "家庭成员手机号"}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        member_phone = data.get('phone_number')
        
        # 验证手机号
        is_valid, message = validate_phone_number(member_phone)
        if not is_valid:
            return jsonify({
                'code': 400,
                'message': message,
                'data': None
            })
        
        # 检查是否存在此用户
        member = User.find_by_phone(member_phone)
        if not member:
            return jsonify({
                'code': 404,
                'message': '该用户不存在',
                'data': None
            })
        
        # 检查角色是否匹配
        if user.role == member.role:
            return jsonify({
                'code': 400,
                'message': '不能添加相同角色的用户为家庭成员',
                'data': None
            })
        
        # 添加家庭关系
        if user.role == 'elderly':
            relationship = FamilyRelationship(user_phone, member_phone)
        else:
            relationship = FamilyRelationship(member_phone, user_phone)
        
        relationship.save()
        
        return jsonify({
            'code': 200,
            'message': '添加家庭成员成功',
            'data': {'member_phone': member_phone}
        })
    except Exception as e:
        logger.error(f"添加家庭成员失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'添加家庭成员失败: {str(e)}',
            'data': None
        })

@user_bp.route('/family/remove', methods=['POST'])
@token_required
def remove_family_member(current_user):
    """
    移除家庭成员API
    
    请求Body:
    {
        "phone_number": "家庭成员手机号"
    }
    
    返回:
    {
        "code": 200,
        "message": "移除家庭成员成功",
        "data": null
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        member_phone = data.get('phone_number')
        
        # 根据角色确定删除条件
        if user.role == 'elderly':
            query = {'elderly_phone': user_phone, 'child_phone': member_phone}
        else:
            query = {'elderly_phone': member_phone, 'child_phone': user_phone}
        
        # 从数据库中删除关系
        delete_result = family_relationships_collection.delete_one(query)
        
        if delete_result.deleted_count == 0:
            return jsonify({
                'code': 404,
                'message': '未找到该家庭成员关系',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '移除家庭成员成功',
            'data': None
        })
    except Exception as e:
        logger.error(f"移除家庭成员失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'移除家庭成员失败: {str(e)}',
            'data': None
        })

@user_bp.route('/security/update', methods=['POST'])
@token_required
def update_security_settings(current_user):
    """
    更新安全设置API
    
    请求Body:
    {
        "settings": {
            "enable_two_factor": true/false,
            "login_notification": true/false
        }
    }
    
    返回:
    {
        "code": 200,
        "message": "更新安全设置成功",
        "data": {更新后的安全设置}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        settings = data.get('settings', {})
        
        # 更新安全设置
        # 这里需要在User模型中添加相应的字段来存储这些设置
        # 先在MongoDB用户文档中更新这些字段
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$set": {
                "security_settings": settings,
                "updated_at": datetime.utcnow()
            }}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '更新安全设置失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '更新安全设置成功',
            'data': settings
        })
    except Exception as e:
        logger.error(f"更新安全设置失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'更新安全设置失败: {str(e)}',
            'data': None
        })

@user_bp.route('/privacy/update', methods=['POST'])
@token_required
def update_privacy_settings(current_user):
    """
    更新隐私设置API
    
    请求Body:
    {
        "settings": {
            "share_health_data": true/false,
            "share_diagnosis_history": true/false
        }
    }
    
    返回:
    {
        "code": 200,
        "message": "更新隐私设置成功",
        "data": {更新后的隐私设置}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        settings = data.get('settings', {})
        
        # 更新隐私设置
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$set": {
                "privacy_settings": settings,
                "updated_at": datetime.utcnow()
            }}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '更新隐私设置失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '更新隐私设置成功',
            'data': settings
        })
    except Exception as e:
        logger.error(f"更新隐私设置失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'更新隐私设置失败: {str(e)}',
            'data': None
        })

@user_bp.route('/notification/update', methods=['POST'])
@token_required
def update_notification_settings(current_user):
    """
    更新通知设置API
    
    请求Body:
    {
        "settings": {
            "medication_reminder": true/false,
            "health_tips": true/false,
            "diagnosis_result": true/false
        }
    }
    
    返回:
    {
        "code": 200,
        "message": "更新通知设置成功",
        "data": {更新后的通知设置}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        settings = data.get('settings', {})
        
        # 更新通知设置
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$set": {
                "notification_settings": settings,
                "updated_at": datetime.utcnow()
            }}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '更新通知设置失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '更新通知设置成功',
            'data': settings
        })
    except Exception as e:
        logger.error(f"更新通知设置失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'更新通知设置失败: {str(e)}',
            'data': None
        })

@user_bp.route('/password/change', methods=['POST'])
@token_required
def change_password(current_user):
    """
    修改密码API
    
    请求Body:
    {
        "old_password": "原密码",
        "new_password": "新密码",
        "confirm_password": "确认新密码"
    }
    
    返回:
    {
        "code": 200,
        "message": "修改密码成功",
        "data": null
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        old_password = data.get('old_password')
        new_password = data.get('new_password')
        confirm_password = data.get('confirm_password')
        
        # 验证原密码
        if not verify_password(old_password, user.password):
            return jsonify({
                'code': 400,
                'message': '原密码错误',
                'data': None
            })
        
        # 验证新密码
        if not new_password:
            return jsonify({
                'code': 400,
                'message': '新密码不能为空',
                'data': None
            })
        
        # 检查新密码强度
        if not check_password_strength(new_password)[0]:
            return jsonify({
                'code': 400,
                'message': '新密码强度不足，密码至少需要8个字符，包含大小写字母和数字',
                'data': None
            })
        
        # 验证确认密码
        if new_password != confirm_password:
            return jsonify({
                'code': 400,
                'message': '两次输入的密码不一致',
                'data': None
            })
        
        # 更新密码
        user.password = hash_password(new_password)
        user.save()
        
        return jsonify({
            'code': 200,
            'message': '修改密码成功',
            'data': None
        })
    except Exception as e:
        logger.error(f"修改密码失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'修改密码失败: {str(e)}',
            'data': None
        })

# 添加紧急联系人管理API
@user_bp.route('/emergency/list', methods=['GET'])
@token_required
def list_emergency_contacts(current_user):
    """
    获取紧急联系人列表API
    
    返回:
    {
        "code": 200,
        "message": "获取紧急联系人成功",
        "data": [
            {
                "name": "联系人姓名",
                "phone_number": "联系人手机号",
                "relationship": "关系"
            }
        ]
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user_data = users_collection.find_one({"phone_number": user_phone})
        
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        # 获取紧急联系人列表
        emergency_contacts = user_data.get('emergency_contacts', [])
        
        return jsonify({
            'code': 200,
            'message': '获取紧急联系人成功',
            'data': emergency_contacts
        })
    except Exception as e:
        logger.error(f"获取紧急联系人失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'获取紧急联系人失败: {str(e)}',
            'data': None
        })

@user_bp.route('/emergency/add', methods=['POST'])
@token_required
def add_emergency_contact(current_user):
    """
    添加紧急联系人API
    
    请求Body:
    {
        "name": "联系人姓名",
        "phone_number": "联系人手机号",
        "relationship": "关系"
    }
    
    返回:
    {
        "code": 200,
        "message": "添加紧急联系人成功",
        "data": {添加的联系人信息}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        
        data = request.get_json()
        name = data.get('name')
        contact_phone = data.get('phone_number')
        relationship = data.get('relationship')
        
        # 验证必填字段
        if not name or not contact_phone or not relationship:
            return jsonify({
                'code': 400,
                'message': '姓名、手机号和关系不能为空',
                'data': None
            })
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(contact_phone)
        if not is_valid:
            return jsonify({
                'code': 400,
                'message': message,
                'data': None
            })
        
        # 创建紧急联系人信息
        emergency_contact = {
            "name": name,
            "phone_number": contact_phone,
            "relationship": relationship,
            "created_at": datetime.utcnow()
        }
        
        # 添加到用户的紧急联系人列表
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$push": {"emergency_contacts": emergency_contact}}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '添加紧急联系人失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '添加紧急联系人成功',
            'data': emergency_contact
        })
    except Exception as e:
        logger.error(f"添加紧急联系人失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'添加紧急联系人失败: {str(e)}',
            'data': None
        })

@user_bp.route('/emergency/update', methods=['POST'])
@token_required
def update_emergency_contact(current_user):
    """
    更新紧急联系人API
    
    请求Body:
    {
        "index": 0,  // 联系人在列表中的索引
        "name": "联系人姓名",
        "phone_number": "联系人手机号",
        "relationship": "关系"
    }
    
    返回:
    {
        "code": 200,
        "message": "更新紧急联系人成功",
        "data": {更新后的联系人信息}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        
        data = request.get_json()
        index = data.get('index')
        name = data.get('name')
        contact_phone = data.get('phone_number')
        relationship = data.get('relationship')
        
        # 验证必填字段
        if index is None:
            return jsonify({
                'code': 400,
                'message': '缺少联系人索引',
                'data': None
            })
        
        if not name or not contact_phone or not relationship:
            return jsonify({
                'code': 400,
                'message': '姓名、手机号和关系不能为空',
                'data': None
            })
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(contact_phone)
        if not is_valid:
            return jsonify({
                'code': 400,
                'message': message,
                'data': None
            })
        
        # 获取用户信息及紧急联系人列表
        user_data = users_collection.find_one({"phone_number": user_phone})
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        emergency_contacts = user_data.get('emergency_contacts', [])
        
        # 验证索引是否有效
        if index < 0 or index >= len(emergency_contacts):
            return jsonify({
                'code': 400,
                'message': '无效的联系人索引',
                'data': None
            })
        
        # 更新紧急联系人信息
        updated_contact = {
            "name": name,
            "phone_number": contact_phone,
            "relationship": relationship,
            "created_at": emergency_contacts[index].get('created_at', datetime.utcnow()),
            "updated_at": datetime.utcnow()
        }
        
        # 构建更新操作
        update_path = f"emergency_contacts.{index}"
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$set": {update_path: updated_contact}}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '更新紧急联系人失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '更新紧急联系人成功',
            'data': updated_contact
        })
    except Exception as e:
        logger.error(f"更新紧急联系人失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'更新紧急联系人失败: {str(e)}',
            'data': None
        })

@user_bp.route('/emergency/delete', methods=['POST'])
@token_required
def delete_emergency_contact(current_user):
    """
    删除紧急联系人API
    
    请求Body:
    {
        "index": 0  // 联系人在列表中的索引
    }
    
    返回:
    {
        "code": 200,
        "message": "删除紧急联系人成功",
        "data": null
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        
        data = request.get_json()
        index = data.get('index')
        
        # 验证索引
        if index is None:
            return jsonify({
                'code': 400,
                'message': '缺少联系人索引',
                'data': None
            })
        
        # 获取用户信息及紧急联系人列表
        user_data = users_collection.find_one({"phone_number": user_phone})
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        emergency_contacts = user_data.get('emergency_contacts', [])
        
        # 验证索引是否有效
        if index < 0 or index >= len(emergency_contacts):
            return jsonify({
                'code': 400,
                'message': '无效的联系人索引',
                'data': None
            })
        
        # 删除紧急联系人
        update_result = users_collection.update_one(
            {"phone_number": user_phone},
            {"$pull": {"emergency_contacts": emergency_contacts[index]}}
        )
        
        if update_result.modified_count == 0:
            return jsonify({
                'code': 400,
                'message': '删除紧急联系人失败',
                'data': None
            })
        
        return jsonify({
            'code': 200,
            'message': '删除紧急联系人成功',
            'data': None
        })
    except Exception as e:
        logger.error(f"删除紧急联系人失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'删除紧急联系人失败: {str(e)}',
            'data': None
        })

@user_bp.route('/family/member_avatar', methods=['GET'])
@token_required
def get_family_member_avatar(current_user):
    """
    获取家庭成员头像API
    
    请求参数:
    - phone_number: 家庭成员手机号
    
    返回:
    {
        "code": 200,
        "message": "获取头像成功",
        "data": {
            "avatar": "头像Base64数据"
        }
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user_data = users_collection.find_one({"phone_number": user_phone})
        
        if not user_data:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        member_phone = request.args.get('phone_number')
        if not member_phone:
            return jsonify({
                'code': 400,
                'message': '缺少家庭成员手机号',
                'data': None
            })
        
        # 验证是否是关联的家庭成员
        user_role = user_data.get('role')
        family_phones = FamilyRelationship.find_family_members(user_phone, user_role)
        
        if member_phone not in family_phones:
            return jsonify({
                'code': 403,
                'message': '没有权限获取该用户头像',
                'data': None
            })
        
        # 获取家庭成员头像
        member_data = users_collection.find_one({"phone_number": member_phone})
        if not member_data:
            return jsonify({
                'code': 404,
                'message': '家庭成员不存在',
                'data': None
            })
        
        avatar = member_data.get('avatar')
        
        return jsonify({
            'code': 200,
            'message': '获取头像成功',
            'data': {
                'avatar': avatar
            }
        })
    except Exception as e:
        logger.error(f"获取家庭成员头像失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'获取家庭成员头像失败: {str(e)}',
            'data': None
        })

@user_bp.route('/device/register', methods=['POST'])
@token_required
def register_device(current_user):
    """
    注册用户设备API，用于推送通知
    
    请求Body:
    {
        "device_token": "设备推送令牌",
        "platform": "平台(ios/android/web)",
        "device_info": {设备详情，可选}
    }
    
    返回:
    {
        "code": 200,
        "message": "设备注册成功",
        "data": {"device_id": "设备ID"}
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        user = User.find_by_phone(user_phone)
        
        if not user:
            return jsonify({
                'code': 404,
                'message': '用户不存在',
                'data': None
            })
        
        data = request.get_json()
        device_token = data.get('device_token')
        platform = data.get('platform')
        device_info = data.get('device_info', {})
        
        if not device_token:
            return jsonify({
                'code': 400,
                'message': '设备令牌不能为空',
                'data': None
            })
        
        if not platform or platform not in ['ios', 'android', 'web']:
            return jsonify({
                'code': 400,
                'message': '平台类型无效',
                'data': None
            })
        
        # 导入设备模型
        from app.models.device import Device
        
        # 检查是否已注册该设备
        existing_device = Device.find_by_user_and_token(user_phone, device_token)
        
        if existing_device:
            # 更新现有设备信息
            existing_device.platform = platform
            existing_device.device_info = device_info
            existing_device.update_last_active()
            device_id = existing_device._id
        else:
            # 创建新设备记录
            device = Device(
                user_phone=user_phone,
                device_token=device_token,
                platform=platform,
                device_info=device_info
            )
            device_id = device.save()
        
        return jsonify({
            'code': 200,
            'message': '设备注册成功',
            'data': {'device_id': str(device_id)}
        })
    except Exception as e:
        logger.error(f"设备注册失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'设备注册失败: {str(e)}',
            'data': None
        })

@user_bp.route('/device/deregister', methods=['POST'])
@token_required
def deregister_device(current_user):
    """
    注销用户设备API
    
    请求Body:
    {
        "device_token": "设备推送令牌"
    }
    
    返回:
    {
        "code": 200,
        "message": "设备注销成功",
        "data": null
    }
    """
    try:
        user_phone = current_user.get('phone_number')
        data = request.get_json()
        device_token = data.get('device_token')
        
        if not device_token:
            return jsonify({
                'code': 400,
                'message': '设备令牌不能为空',
                'data': None
            })
        
        # 导入设备模型
        from app.models.device import Device
        
        # 查找设备记录
        device = Device.find_by_user_and_token(user_phone, device_token)
        
        if device:
            device.delete()
            return jsonify({
                'code': 200,
                'message': '设备注销成功',
                'data': None
            })
        else:
            return jsonify({
                'code': 404,
                'message': '设备记录不存在',
                'data': None
            })
    except Exception as e:
        logger.error(f"设备注销失败: {str(e)}")
        return jsonify({
            'code': 500,
            'message': f'设备注销失败: {str(e)}',
            'data': None
        }) 