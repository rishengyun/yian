from datetime import datetime
from flask import request, jsonify

from . import medication_bp
from app.models.medication import Medication
from app.models.user import User, FamilyRelationship
from app.utils.auth import token_required
from app.utils.validators import validate_date_format, validate_time_format
from datetime import datetime

from flask import request, jsonify

from app.models.medication import Medication
from app.models.user import User, FamilyRelationship
from app.utils.auth import token_required
from app.utils.validators import validate_date_format, validate_time_format
from . import medication_bp


# 获取用药提醒列表
@medication_bp.route('/list', methods=['GET'])
@token_required
def get_medication_list(current_user):
    user_phone = current_user.get('phone_number')
    
    try:
        medications = Medication.find_by_user(user_phone)
        result = []
        
        for medication in medications:
            medication_dict = medication.to_dict()
            # 将ObjectId转换为字符串
            if hasattr(medication, '_id'):
                medication_dict['id'] = str(medication._id)
            
            # 不在列表接口返回大量图片数据
            if 'image_data' in medication_dict:
                del medication_dict['image_data']
                if medication_dict.get('image_url') is None and hasattr(medication, '_id'):
                    # 如果有图片数据但没有URL，生成一个API URL
                    medication_dict['image_url'] = f"/api/medication/image/{str(medication._id)}"
                
            result.append(medication_dict)
        
        return jsonify({
            "success": True,
            "data": result
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取用药提醒列表失败: {str(e)}"
        }), 500

# 添加用药提醒
@medication_bp.route('/add', methods=['POST'])
@token_required
def add_medication(current_user):
    user_phone = current_user.get('phone_number')
    data = request.json
    
    # 验证必要字段
    required_fields = ["medication_name", "dosage", "unit", "times", "start_date", "end_date"]
    for field in required_fields:
        if field not in data:
            return jsonify({
                "success": False,
                "message": f"缺少必要字段: {field}"
            }), 400
    
    # 验证日期格式
    if not validate_date_format(data["start_date"]) or not validate_date_format(data["end_date"]):
        return jsonify({
            "success": False,
            "message": "日期格式错误，应为YYYY-MM-DD"
        }), 400
    
    # 验证时间格式
    for time in data["times"]:
        if not validate_time_format(time):
            return jsonify({
                "success": False,
                "message": "时间格式错误，应为HH:MM"
            }), 400
    
    # 创建新的用药提醒
    try:
        medication = Medication(
            user_phone=user_phone,
            medication_name=data["medication_name"],
            dosage=data["dosage"],
            unit=data["unit"],
            times=data["times"],
            start_date=data["start_date"],
            end_date=data["end_date"],
            image_url=data.get("image_url"),
            image_data=data.get("image_data")  # 如果前端直接提供了base64图片数据
        )
        
        medication_id = medication.save()
        
        # 获取base64编码的图片数据
        image_base64 = medication.get_image(decode=False) if medication.image_data else None
        
        return jsonify({
            "success": True,
            "message": "添加用药提醒成功",
            "data": {
                "id": str(medication_id),
                "image_url": f"/api/medication/image/{str(medication_id)}" if medication.image_data else None,
                "image_data": f"data:image/jpeg;base64,{image_base64}" if image_base64 else None
            }
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"添加用药提醒失败: {str(e)}"
        }), 500

# 更新用药提醒
@medication_bp.route('/update', methods=['PUT'])
@token_required
def update_medication(current_user):
    user_phone = current_user.get('phone_number')
    data = request.json
    
    # 验证必要字段
    if "id" not in data:
        return jsonify({
            "success": False,
            "message": "缺少用药提醒ID"
        }), 400
    
    try:
        medication_id = data["id"]
        medication = Medication.find_by_id(medication_id)
        
        if not medication:
            return jsonify({
                "success": False,
                "message": "未找到指定的用药提醒"
            }), 404
        
        # 验证权限
        if medication.user_phone != user_phone:
            return jsonify({
                "success": False,
                "message": "无权操作此用药提醒"
            }), 403
        
        # 更新字段
        if "medication_name" in data:
            medication.medication_name = data["medication_name"]
        if "dosage" in data:
            medication.dosage = data["dosage"]
        if "unit" in data:
            medication.unit = data["unit"]
        if "times" in data:
            # 验证时间格式
            for time in data["times"]:
                if not validate_time_format(time):
                    return jsonify({
                        "success": False,
                        "message": "时间格式错误，应为HH:MM"
                    }), 400
            medication.times = data["times"]
        if "start_date" in data:
            if not validate_date_format(data["start_date"]):
                return jsonify({
                    "success": False,
                    "message": "开始日期格式错误，应为YYYY-MM-DD"
                }), 400
            medication.start_date = data["start_date"]
        if "end_date" in data:
            if not validate_date_format(data["end_date"]):
                return jsonify({
                    "success": False,
                    "message": "结束日期格式错误，应为YYYY-MM-DD"
                }), 400
            medication.end_date = data["end_date"]
        if "image_url" in data:
            medication.image_url = data["image_url"]
        if "image_data" in data:
            # 如果前端直接提供了base64图片数据
            medication.set_image(data["image_data"], encode=False)
        
        medication.save()
        
        # 获取base64编码的图片数据
        image_base64 = medication.get_image(decode=False) if medication.image_data else None
        
        return jsonify({
            "success": True,
            "message": "更新用药提醒成功",
            "data": {
                "id": str(medication._id),
                "image_url": f"/api/medication/image/{str(medication._id)}" if medication.image_data else medication.image_url,
                "image_data": f"data:image/jpeg;base64,{image_base64}" if image_base64 else None
            }
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"更新用药提醒失败: {str(e)}"
        }), 500

# 删除用药提醒
@medication_bp.route('/delete', methods=['DELETE'])
@token_required
def delete_medication(current_user):
    user_phone = current_user.get('phone_number')
    medication_id = request.args.get('id')
    
    if not medication_id:
        return jsonify({
            "success": False,
            "message": "缺少用药提醒ID"
        }), 400
    
    try:
        medication = Medication.find_by_id(medication_id)
        
        if not medication:
            return jsonify({
                "success": False,
                "message": "未找到指定的用药提醒"
            }), 404
        
        # 验证权限
        if medication.user_phone != user_phone:
            return jsonify({
                "success": False,
                "message": "无权操作此用药提醒"
            }), 403
        
        # 删除用药提醒
        success = medication.delete()
        
        if success:
            return jsonify({
                "success": True,
                "message": "删除用药提醒成功"
            })
        else:
            return jsonify({
                "success": False,
                "message": "删除用药提醒失败"
            }), 500
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"删除用药提醒失败: {str(e)}"
        }), 500

# 上传药品图片
@medication_bp.route('/upload_image', methods=['POST'])
@token_required
def upload_medication_image(current_user):
    user_phone = current_user.get('phone_number')
    
    if 'image' not in request.files:
        return jsonify({
            "success": False,
            "message": "未提供图片"
        }), 400
    
    file = request.files['image']
    
    if file.filename == '':
        return jsonify({
            "success": False,
            "message": "未选择图片"
        }), 400
    
    try:
        # 读取文件内容
        image_data = file.read()
        
        # 可选：限制文件大小
        max_size = 5 * 1024 * 1024  # 5MB
        if len(image_data) > max_size:
            return jsonify({
                "success": False,
                "message": "图片大小不能超过5MB"
            }), 400
        
        # 创建临时的Medication对象（仅用于存储图片）
        # 或者也可以关联到已有的药品记录
        medication_id = request.form.get('medication_id')
        
        if medication_id:
            # 关联到已有记录
            medication = Medication.find_by_id(medication_id)
            
            if not medication:
                return jsonify({
                    "success": False,
                    "message": "未找到指定的用药提醒"
                }), 404
            
            # 验证权限
            if medication.user_phone != user_phone:
                return jsonify({
                    "success": False,
                    "message": "无权操作此用药提醒"
                }), 403
                
            # 设置图片并保存
            medication.set_image(image_data)
            medication.save()
            
            # 获取base64编码的图片数据
            image_base64 = medication.get_image(decode=False)
            
            return jsonify({
                "success": True,
                "message": "图片上传成功",
                "data": {
                    "id": str(medication._id),
                    "image_url": f"/api/medication/image/{str(medication._id)}",
                    "image_data": f"data:image/jpeg;base64,{image_base64}"
                }
            })
        else:
            # 创建临时记录，仅用于存储图片
            temp_medication = Medication(
                user_phone=user_phone,
                medication_name="临时记录",
                dosage=0,
                unit="",
                times=[],
                start_date=datetime.now().strftime("%Y-%m-%d"),
                end_date=datetime.now().strftime("%Y-%m-%d")
            )
            
            # 设置图片并保存
            temp_medication.set_image(image_data)
            temp_id = temp_medication.save()
            
            # 获取base64编码的图片数据
            image_base64 = temp_medication.get_image(decode=False)
            
            return jsonify({
                "success": True,
                "message": "图片上传成功",
                "data": {
                    "id": str(temp_id),
                    "image_url": f"/api/medication/image/{str(temp_id)}",
                    "image_data": f"data:image/jpeg;base64,{image_base64}",
                    "temp": True  # 标记为临时记录，前端可以知道需要关联到正式记录
                }
            })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"图片上传失败: {str(e)}"
        }), 500

# 获取药品图片
@medication_bp.route('/image/<medication_id>', methods=['GET'])
def get_medication_image(medication_id):
    try:
        medication = Medication.find_by_id(medication_id)
        
        if not medication or not medication.image_data:
            return jsonify({
                "success": False,
                "message": "未找到图片"
            }), 404
        
        # 获取base64编码的图片数据
        image_base64 = medication.get_image(decode=False)
        
        if not image_base64:
            return jsonify({
                "success": False,
                "message": "图片数据无效"
            }), 404
        
        # 确定图片类型
        content_type = "image/jpeg"  # 默认JPEG
        
        # 返回带有base64编码的JSON响应
        return jsonify({
            "success": True,
            "data": {
                "image_data": f"data:{content_type};base64,{image_base64}",
                "content_type": content_type
            }
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取图片失败: {str(e)}"
        }), 500

# 标记用药状态
@medication_bp.route('/mark_taken', methods=['POST'])
@token_required
def mark_medication_taken(current_user):
    user_phone = current_user.get('phone_number')
    data = request.json
    
    # 验证必要字段
    required_fields = ["medication_id", "date", "time", "status"]
    for field in required_fields:
        if field not in data:
            return jsonify({
                "success": False,
                "message": f"缺少必要字段: {field}"
            }), 400
    
    # 验证日期和时间格式
    if not validate_date_format(data["date"]):
        return jsonify({
            "success": False,
            "message": "日期格式错误，应为YYYY-MM-DD"
        }), 400
    
    if not validate_time_format(data["time"]):
        return jsonify({
            "success": False,
            "message": "时间格式错误，应为HH:MM"
        }), 400
    
    try:
        medication = Medication.find_by_id(data["medication_id"])
        
        if not medication:
            return jsonify({
                "success": False,
                "message": "未找到指定的用药提醒"
            }), 404
        
        # 验证权限
        if medication.user_phone != user_phone:
            return jsonify({
                "success": False,
                "message": "无权操作此用药提醒"
            }), 403
        
        # 更新用药状态
        success = medication.update_status(
            data["date"],
            data["time"],
            data["status"]
        )
        
        if success:
            return jsonify({
                "success": True,
                "message": "更新用药状态成功"
            })
        else:
            return jsonify({
                "success": False,
                "message": "更新用药状态失败"
            }), 500
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"更新用药状态失败: {str(e)}"
        }), 500

# 获取日期用药提醒
@medication_bp.route('/daily', methods=['GET'])
@token_required
def get_daily_medications(current_user):
    user_phone = current_user.get('phone_number')
    date_str = request.args.get('date')
    elderly_phone = request.args.get('elderly_phone')
    user_role = current_user.get('role')
    
    # 处理子女查看老人药物记录的情况
    if user_role == 'child' and elderly_phone:
        # 验证子女与老人的关联关系
        relationships = FamilyRelationship.find_family_members(user_phone, "child")
        if elderly_phone not in relationships:
            return jsonify({
                "success": False,
                "message": "无权访问此老人的用药提醒"
            }), 403
        
        try:
            # 子女查看老人的所有用药记录，不受日期限制
            if not date_str:
                medications = Medication.find_by_user(elderly_phone)
            else:
                if not validate_date_format(date_str):
                    return jsonify({
                        "success": False,
                        "message": "日期格式错误，应为YYYY-MM-DD"
                    }), 400
                medications = Medication.find_by_date(elderly_phone, date_str)
            
            result = []
            for medication in medications:
                medication_dict = medication.to_dict()
                # 将ObjectId转换为字符串
                if hasattr(medication, '_id'):
                    medication_dict['id'] = str(medication._id)
                    
                # 处理每个时间点的用药状态
                medication_dict['daily_status'] = []
                for time in medication.times:
                    if date_str:
                        key = f"{date_str}_{time}"
                        status = medication.medication_taken.get(key, False)
                    else:
                        # 如果没有日期，显示最新的状态（今天）
                        today = datetime.now().strftime("%Y-%m-%d")
                        key = f"{today}_{time}"
                        status = medication.medication_taken.get(key, False)
                    
                    medication_dict['daily_status'].append({
                        "time": time,
                        "taken": status
                    })
                
                # 获取base64编码的图片数据
                image_base64 = medication.get_image(decode=False) if medication.image_data else None
                
                # 处理图片数据
                if 'image_data' in medication_dict:
                    del medication_dict['image_data']
                    if medication_dict.get('image_url') is None and hasattr(medication, '_id'):
                        # 如果有图片数据但没有URL，生成一个API URL
                        medication_dict['image_url'] = f"/api/medication/image/{str(medication._id)}"
                    
                    # 添加base64编码的图片数据
                    if image_base64:
                        medication_dict['image_data'] = f"data:image/jpeg;base64,{image_base64}"
                    
                result.append(medication_dict)
            
            return jsonify({
                "success": True,
                "data": result
            })
        except Exception as e:
            return jsonify({
                "success": False,
                "message": f"获取用药提醒失败: {str(e)}"
            }), 500
    
    # 原有的老人查看自己药物记录的逻辑
    if not date_str:
        return jsonify({
            "success": False,
            "message": "缺少日期参数"
        }), 400
    
    if not validate_date_format(date_str):
        return jsonify({
            "success": False,
            "message": "日期格式错误，应为YYYY-MM-DD"
        }), 400
    
    try:
        medications = Medication.find_by_date(user_phone, date_str)
        result = []
        
        for medication in medications:
            medication_dict = medication.to_dict()
            # 将ObjectId转换为字符串
            if hasattr(medication, '_id'):
                medication_dict['id'] = str(medication._id)
                
            # 处理每个时间点的用药状态
            medication_dict['daily_status'] = []
            for time in medication.times:
                key = f"{date_str}_{time}"
                status = medication.medication_taken.get(key, False)
                medication_dict['daily_status'].append({
                    "time": time,
                    "taken": status
                })
            
            # 获取base64编码的图片数据
            image_base64 = medication.get_image(decode=False) if medication.image_data else None
            
            # 处理图片数据
            if 'image_data' in medication_dict:
                del medication_dict['image_data']
                if medication_dict.get('image_url') is None and hasattr(medication, '_id'):
                    # 如果有图片数据但没有URL，生成一个API URL
                    medication_dict['image_url'] = f"/api/medication/image/{str(medication._id)}"
                
                # 添加base64编码的图片数据
                if image_base64:
                    medication_dict['image_data'] = f"data:image/jpeg;base64,{image_base64}"
                
            result.append(medication_dict)
        
        return jsonify({
            "success": True,
            "data": result
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取用药提醒失败: {str(e)}"
        }), 500

# 发送用药提醒
@medication_bp.route('/reminder/send', methods=['POST'])
def send_medication_reminder():
    # 此接口通常由定时任务触发，而不是直接暴露给前端
    # 简化版实现，实际使用时需要配合定时任务系统
    try:
        current_time = datetime.now().strftime("%H:%M")
        reminders = Medication.find_pending_reminders(current_time)
        
        # 处理每个提醒
        for reminder in reminders:
            medication = reminder["medication"]
            time = reminder["reminder_time"]
            
            # 此处需实现推送通知逻辑
            # 示例：可以集成推送服务
            print(f"向用户 {medication.user_phone} 发送用药提醒: {medication.medication_name}, 时间: {time}")
            
            # TODO: 实现实际的推送服务集成
        
        return jsonify({
            "success": True,
            "message": "用药提醒发送成功"
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"用药提醒发送失败: {str(e)}"
        }), 500

# 同步用药提醒数据给子女
@medication_bp.route('/sync', methods=['GET'])
@token_required
def sync_medication_data(current_user):
    user_phone = current_user.get('phone_number')
    user = User.find_by_phone(user_phone)
    
    if not user:
        return jsonify({
            "success": False,
            "message": "用户不存在"
        }), 404
    
    try:
        # 如果是老人，获取关联的子女
        if user.role == "elderly":
            # 获取老人的用药提醒列表
            medications = Medication.find_by_user(user_phone)
            medication_list = []
            
            for medication in medications:
                medication_dict = medication.to_dict()
                if hasattr(medication, '_id'):
                    medication_dict['id'] = str(medication._id)
                
                # 不在同步接口返回大量图片数据
                if 'image_data' in medication_dict:
                    del medication_dict['image_data']
                    if medication_dict.get('image_url') is None and hasattr(medication, '_id'):
                        # 如果有图片数据但没有URL，生成一个API URL
                        medication_dict['image_url'] = f"/api/medication/image/{str(medication._id)}"
                
                medication_list.append(medication_dict)
            
            # 暂不实际发送到子女设备，仅返回数据
            return jsonify({
                "success": True,
                "message": "用药提醒数据同步成功",
                "data": {
                    "elderly_phone": user_phone,
                    "medications": medication_list
                }
            })
        
        # 如果是子女，获取关联的老人
        elif user.role == "child":
            elderly_phone = request.args.get('elderly_phone')
            
            if not elderly_phone:
                # 获取所有关联的老人
                elderly_phones = FamilyRelationship.find_family_members(user_phone, "child")
                
                if not elderly_phones:
                    return jsonify({
                        "success": False,
                        "message": "未找到关联的老人"
                    }), 404
                
                # 默认使用第一个老人
                elderly_phone = elderly_phones[0]
            
            # 验证关联关系
            relationships = FamilyRelationship.find_family_members(user_phone, "child")
            if elderly_phone not in relationships:
                return jsonify({
                    "success": False,
                    "message": "无权访问此老人的用药提醒"
                }), 403
            
            # 获取老人的用药提醒列表
            medications = Medication.find_by_user(elderly_phone)
            medication_list = []
            
            for medication in medications:
                medication_dict = medication.to_dict()
                if hasattr(medication, '_id'):
                    medication_dict['id'] = str(medication._id)
                
                # 不在同步接口返回大量图片数据
                if 'image_data' in medication_dict:
                    del medication_dict['image_data']
                    if medication_dict.get('image_url') is None and hasattr(medication, '_id'):
                        # 如果有图片数据但没有URL，生成一个API URL
                        medication_dict['image_url'] = f"/api/medication/image/{str(medication._id)}"
                
                medication_list.append(medication_dict)
            
            # 获取老人信息
            elderly = User.find_by_phone(elderly_phone)
            elderly_info = {
                "phone_number": elderly.phone_number,
                "name": elderly.name,
                "avatar": elderly.avatar
            }
            
            return jsonify({
                "success": True,
                "data": {
                    "elderly": elderly_info,
                    "medications": medication_list
                }
            })
        
        else:
            return jsonify({
                "success": False,
                "message": "角色类型错误"
            }), 400
            
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"同步用药提醒数据失败: {str(e)}"
        }), 500 