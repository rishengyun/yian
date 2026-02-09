import logging

from flask import request, jsonify

from app.api.auth import auth_bp
from app.models.user import User, FamilyRelationship
from app.utils.auth_utils import (
    generate_sms_code,
    save_sms_code,
    verify_sms_code,
    generate_captcha,
    verify_captcha,
    hash_password,
    verify_password,
    check_password_strength,
    create_access_token,
    validate_phone_number
)
from app.utils.sms_service import SMSService

logger = logging.getLogger(__name__)

# 发送短信验证码
@auth_bp.route('/send_sms_code', methods=['POST'])
def send_sms_code():
    """
    发送短信验证码API
    
    请求Body:
    {
        "phone_number": "手机号码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "code": "验证码" // 仅在环境限制时返回
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        # 生成验证码
        code = generate_sms_code()
        
        # 发送验证码
        result = SMSService.send_verification_code(phone_number, code)
        if result["success"]:
            # 保存验证码到Redis
            save_sms_code(phone_number, code)
            # 直接返回验证码
            return jsonify({
                "success": True, 
                "message": "验证码已生成",
                "code": code  # 直接返回验证码
            }), 200
        else:
            return jsonify({"success": False, "message": result["message"]}), 500
    
    except Exception as e:
        logger.error(f"发送验证码时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 验证短信验证码
@auth_bp.route('/verify_sms_code', methods=['POST'])
def verify_sms_code_api():
    """
    验证短信验证码API
    
    请求Body:
    {
        "phone_number": "手机号码",
        "code": "验证码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容"
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        code = data.get('code')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        if not code:
            return jsonify({"success": False, "message": "验证码不能为空"}), 400
        
        # 验证码验证
        if verify_sms_code(phone_number, code):
            return jsonify({"success": True, "message": "验证码验证成功"}), 200
        else:
            return jsonify({"success": False, "message": "验证码错误或已过期"}), 400
    
    except Exception as e:
        logger.error(f"验证验证码时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 注册第一步：验证手机号
@auth_bp.route('/register/verify_phone', methods=['POST'])
def register_verify_phone():
    """
    注册第一步：验证手机号
    
    请求Body:
    {
        "phone_number": "手机号码",
        "code": "验证码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "step": 1,
        "next_step": 2
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        code = data.get('code')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        if not code:
            return jsonify({"success": False, "message": "验证码不能为空"}), 400
        
        # 检查手机号是否已注册
        if User.phone_exists(phone_number):
            return jsonify({"success": False, "message": "该手机号已注册"}), 400
        
        # 验证码验证
        if verify_sms_code(phone_number, code):
            return jsonify({
                "success": True, 
                "message": "手机号验证成功", 
                "step": 1, 
                "next_step": 2
            }), 200
        else:
            return jsonify({"success": False, "message": "验证码错误或已过期"}), 400
    
    except Exception as e:
        logger.error(f"验证手机号时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 注册第二步：设置个人资料和密码（合并步骤）
@auth_bp.route('/register/set_profile', methods=['POST'])
def register_set_profile():
    """
    注册第二步：设置个人资料和密码
    
    请求Body:
    {
        "phone_number": "手机号码",
        "avatar": "头像Base64编码",
        "name": "姓名",
        "gender": "性别(male/female)",
        "birthday": "生日(YYYY-MM-DD)",
        "password": "密码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "step": 2,
        "next_step": 3
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        avatar = data.get('avatar')
        name = data.get('name')
        gender = data.get('gender')
        birthday = data.get('birthday')
        password = data.get('password')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        # 验证必填字段
        if not name:
            return jsonify({"success": False, "message": "姓名不能为空"}), 400
        
        if not gender or gender not in ["male", "female"]:
            return jsonify({"success": False, "message": "性别必须是male或female"}), 400
        
        if not birthday:
            return jsonify({"success": False, "message": "生日不能为空"}), 400
        
        # 验证生日格式
        try:
            from datetime import datetime
            datetime.strptime(birthday, "%Y-%m-%d")
        except ValueError:
            return jsonify({"success": False, "message": "生日格式错误，应为YYYY-MM-DD"}), 400
        
        if not password:
            return jsonify({"success": False, "message": "密码不能为空"}), 400
        
        # 检查密码强度
        is_strong, message = check_password_strength(password)
        if not is_strong:
            return jsonify({"success": False, "message": message}), 400
        
        # 保存用户资料和密码到临时存储
        from app.utils.auth_utils import redis_client, in_memory_storage
        
        key = f"register_temp:{phone_number}"
        user_data = {
            "avatar": avatar,
            "name": name,
            "gender": gender,
            "birthday": birthday,
            "password": hash_password(password)
        }
        
        import json
        try:
            # 尝试使用Redis
            redis_client.setex(key, 1800, json.dumps(user_data))  # 30分钟过期
        except Exception as e:
            logger.warning(f"无法保存到Redis: {str(e)}，使用内存存储")
            # 使用内存存储
            in_memory_storage[key] = user_data
        
        return jsonify({
            "success": True, 
            "message": "个人资料和密码设置成功", 
            "step": 2, 
            "next_step": 3
        }), 200
    
    except Exception as e:
        logger.error(f"设置个人资料和密码时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 注册第三步：设置用户角色并关联亲属手机号
@auth_bp.route('/register/set_role', methods=['POST'])
def register_set_role():
    """
    注册第三步：设置用户角色并关联亲属手机号
    
    请求Body:
    {
        "phone_number": "手机号码",
        "role": "elderly/child",
        "relative_phone": "亲属手机号"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "token": "JWT令牌",
        "user_info": {
            "phone_number": "手机号",
            "role": "角色"
        },
        "warning": "警告信息（可选）"
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        role = data.get('role')
        relative_phone = data.get('relative_phone')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        # 验证亲属手机号格式
        is_valid, message = validate_phone_number(relative_phone)
        if not is_valid:
            return jsonify({"success": False, "message": f"亲属{message}"}), 400
        
        # 检查是否为同一手机号
        if phone_number == relative_phone:
            return jsonify({"success": False, "message": "不能与自己的手机号关联"}), 400
        
        if not role:
            return jsonify({"success": False, "message": "角色不能为空"}), 400
        
        if role not in ["elderly", "child"]:
            return jsonify({"success": False, "message": "角色必须是elderly或child"}), 400
        
        # 从Redis或内存存储获取之前设置的用户资料和密码
        from app.utils.auth_utils import redis_client, in_memory_storage
        import json
        key = f"register_temp:{phone_number}"
        user_data = None
        
        try:
            # 尝试从Redis获取
            redis_value = redis_client.get(key)
            if redis_value:
                user_data = json.loads(redis_value.decode('utf-8'))
        except Exception:
            pass
            
        # 如果Redis中没有，尝试从内存存储获取
        if not user_data and key in in_memory_storage:
            user_data = in_memory_storage[key]
            if isinstance(user_data, bytes):
                user_data = json.loads(user_data.decode('utf-8'))
        
        if not user_data:
            return jsonify({
                "success": False, 
                "message": "注册会话已过期，请重新开始注册流程"
            }), 400
        
        # 创建用户
        user = User(
            phone_number=phone_number,
            password=user_data["password"],
            role=role,
            name=user_data["name"],
            avatar=user_data["avatar"]
        )
        
        # 添加其他用户信息
        user.gender = user_data["gender"]
        user.birthday = user_data["birthday"]
        user.save()
        
        # 检查亲属手机号是否存在
        relative = User.find_by_phone(relative_phone)
        warning_message = None
        
        if relative:
            # 亲属角色验证：老人关联子女，子女关联老人
            if role == "elderly" and relative.role != "child":
                warning_message = "亲属账号不是子女角色，请确认关联的正确性"
            elif role == "child" and relative.role != "elderly":
                warning_message = "亲属账号不是老人角色，请确认关联的正确性"
        else:
            warning_message = "亲属手机号未注册，但已完成关联，请提醒亲属尽快注册"
        
        # 创建家庭关系
        if role == "elderly":
            relationship = FamilyRelationship(
                elderly_phone=phone_number,
                child_phone=relative_phone
            )
        else:
            relationship = FamilyRelationship(
                elderly_phone=relative_phone,
                child_phone=phone_number
            )
        relationship.save()
        
        # 创建JWT令牌
        token = create_access_token({"phone_number": phone_number, "role": role})
        
        # 清理临时数据
        try:
            redis_client.delete(key)
        except Exception:
            pass
            
        if key in in_memory_storage:
            del in_memory_storage[key]
        
        response = {
            "success": True,
            "message": "注册成功",
            "token": token,
            "user_info": {
                "phone_number": phone_number,
                "name": user_data["name"],
                "role": role
            }
        }
        
        if warning_message:
            response["warning"] = warning_message
        
        return jsonify(response), 201
    
    except Exception as e:
        logger.error(f"设置用户角色时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 生成图形验证码
@auth_bp.route('/captcha', methods=['GET'])
def get_captcha():
    """
    生成图形验证码API
    
    返回:
    {
        "success": true/false,
        "captcha_id": "验证码ID",
        "image": "Base64编码的图片"
    }
    """
    try:
        captcha_data = generate_captcha()
        return jsonify({
            "success": True,
            "captcha_id": captcha_data["captcha_id"],
            "image": captcha_data["image"]
        }), 200
    
    except Exception as e:
        logger.error(f"生成验证码时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 验证码登录
@auth_bp.route('/login/sms', methods=['POST'])
def login_with_sms():
    """
    短信验证码登录API
    
    请求Body:
    {
        "phone_number": "手机号码",
        "code": "验证码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "token": "JWT令牌",
        "user_info": {
            "phone_number": "手机号",
            "role": "角色"
        }
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        code = data.get('code')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        if not code:
            return jsonify({"success": False, "message": "验证码不能为空"}), 400
        
        # 检查手机号是否已注册
        user = User.find_by_phone(phone_number)
        if not user:
            return jsonify({"success": False, "message": "该手机号未注册"}), 400
        
        # 验证验证码
        if verify_sms_code(phone_number, code):
            # 创建JWT令牌
            token = create_access_token({
                "phone_number": phone_number, 
                "role": user.role
            })
            
            return jsonify({
                "success": True,
                "message": "登录成功",
                "token": token,
                "user_info": {
                    "phone_number": user.phone_number,
                    "role": user.role
                }
            }), 200
        else:
            return jsonify({"success": False, "message": "验证码错误或已过期"}), 400
    
    except Exception as e:
        logger.error(f"短信验证码登录时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500

# 密码登录
@auth_bp.route('/login/password', methods=['POST'])
def login_with_password():
    """
    密码登录API
    
    请求Body:
    {
        "phone_number": "手机号码",
        "password": "密码",
        "captcha_id": "图形验证码ID",
        "captcha_code": "图形验证码"
    }
    
    返回:
    {
        "success": true/false,
        "message": "消息内容",
        "token": "JWT令牌",
        "user_info": {
            "phone_number": "手机号",
            "role": "角色"
        }
    }
    """
    try:
        data = request.get_json()
        phone_number = data.get('phone_number')
        password = data.get('password')
        captcha_id = data.get('captcha_id')
        captcha_code = data.get('captcha_code')
        
        # 验证手机号格式
        is_valid, message = validate_phone_number(phone_number)
        if not is_valid:
            return jsonify({"success": False, "message": message}), 400
        
        if not password:
            return jsonify({"success": False, "message": "密码不能为空"}), 400
            
        if not captcha_id or not captcha_code:
            return jsonify({"success": False, "message": "验证码ID和验证码不能为空"}), 400
        
        # 验证图形验证码
        if not verify_captcha(captcha_id, captcha_code):
            return jsonify({"success": False, "message": "图形验证码错误或已过期"}), 400
        
        # 查找用户
        user = User.find_by_phone(phone_number)
        if not user:
            return jsonify({"success": False, "message": "该手机号未注册"}), 400
        
        # 验证密码
        if verify_password(password, user.password):
            # 创建JWT令牌
            token = create_access_token({
                "phone_number": phone_number, 
                "role": user.role
            })
            
            return jsonify({
                "success": True,
                "message": "登录成功",
                "token": token,
                "user_info": {
                    "phone_number": user.phone_number,
                    "role": user.role
                }
            }), 200
        else:
            return jsonify({"success": False, "message": "密码错误"}), 400
    
    except Exception as e:
        logger.error(f"密码登录时出错: {str(e)}")
        return jsonify({"success": False, "message": "服务器错误"}), 500 