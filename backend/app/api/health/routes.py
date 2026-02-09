import logging
from datetime import datetime

from flask import request, jsonify

from app.api.health import health_bp
from app.models.health import HealthRecord
from app.utils.auth import token_required
from app.utils.validators import validate_health_data

logger = logging.getLogger(__name__)

# 血压相关接口
@health_bp.route('/blood_pressure/update', methods=['POST'])
@token_required
def update_blood_pressure(current_user):
    """更新血压数据"""
    try:
        data = request.get_json()
        
        # 验证数据
        if not validate_health_data(data, 'blood_pressure'):
            return jsonify({"success": False, "message": "无效的血压数据格式"}), 400
        
        # 创建血压记录
        health_record = HealthRecord(
            user_phone=current_user["phone_number"],
            record_type="blood_pressure",
            value={
                "systolic": data["systolic"],  # 收缩压
                "diastolic": data["diastolic"]  # 舒张压
            }
        )
        
        # 保存到数据库
        health_record.save()
        
        return jsonify({"success": True, "message": "血压数据更新成功"}), 200
    
    except Exception as e:
        logger.error(f"更新血压数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

@health_bp.route('/blood_pressure/get', methods=['GET'])
@token_required
def get_blood_pressure(current_user):
    """获取血压数据"""
    try:
        # 获取最新血压记录
        blood_pressure = HealthRecord.get_latest_blood_pressure(current_user["phone_number"])
        
        if blood_pressure:
            # 确保时间戳是中国时区
            timestamp = blood_pressure["timestamp"]
            if isinstance(timestamp, datetime):
                timestamp_str = timestamp.strftime("%Y-%m-%d %H:%M:%S")
            else:
                # 如果已经是字符串或其他格式，直接使用
                timestamp_str = str(timestamp)
                
            return jsonify({
                "success": True,
                "data": {
                    "systolic": blood_pressure["value"]["systolic"],
                    "diastolic": blood_pressure["value"]["diastolic"],
                    "timestamp": timestamp_str,
                    "timezone": "GMT+8"  # 显式指定时区
                }
            }), 200
        else:
            return jsonify({"success": True, "data": None, "message": "未找到血压数据"}), 200
    
    except Exception as e:
        logger.error(f"获取血压数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

# 血糖相关接口
@health_bp.route('/blood_sugar/update', methods=['POST'])
@token_required
def update_blood_sugar(current_user):
    """更新血糖数据"""
    try:
        data = request.get_json()
        
        # 验证数据
        if not validate_health_data(data, 'blood_sugar'):
            return jsonify({"success": False, "message": "无效的血糖数据格式"}), 400
        
        # 创建血糖记录
        health_record = HealthRecord(
            user_phone=current_user["phone_number"],
            record_type="blood_sugar",
            value=data["value"]  # 血糖值
        )
        
        # 保存到数据库
        health_record.save()
        
        return jsonify({"success": True, "message": "血糖数据更新成功"}), 200
    
    except Exception as e:
        logger.error(f"更新血糖数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

@health_bp.route('/blood_sugar/get_trend', methods=['GET'])
@token_required
def get_blood_sugar_trend(current_user):
    """获取血糖趋势数据"""
    try:
        # 获取请求参数
        days = request.args.get('days', default=7, type=int)
        
        # 获取血糖趋势记录
        blood_sugar_records = HealthRecord.get_blood_sugar_trend(current_user["phone_number"], days)
        
        # 格式化数据
        formatted_records = []
        for record in blood_sugar_records:
            # 格式化时间戳
            timestamp = record["timestamp"]
            if isinstance(timestamp, datetime):
                timestamp_str = timestamp.strftime("%Y-%m-%d %H:%M:%S")
            else:
                timestamp_str = str(timestamp)
                
            formatted_records.append({
                "value": record["value"],
                "timestamp": timestamp_str
            })
        
        return jsonify({
            "success": True,
            "data": formatted_records,
            "timezone": "GMT+8"  # 显式指定时区
        }), 200
    
    except Exception as e:
        logger.error(f"获取血糖趋势数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

# 心率相关接口
@health_bp.route('/heart_rate/update', methods=['POST'])
@token_required
def update_heart_rate(current_user):
    """更新心率数据"""
    try:
        data = request.get_json()
        
        # 验证数据
        if not validate_health_data(data, 'heart_rate'):
            return jsonify({"success": False, "message": "无效的心率数据格式"}), 400
        
        # 创建心率记录
        health_record = HealthRecord(
            user_phone=current_user["phone_number"],
            record_type="heart_rate",
            value=data["value"]  # 心率值
        )
        
        # 保存到数据库
        health_record.save()
        
        return jsonify({"success": True, "message": "心率数据更新成功"}), 200
    
    except Exception as e:
        logger.error(f"更新心率数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

@health_bp.route('/heart_rate/get_24h', methods=['GET'])
@token_required
def get_24h_heart_rate(current_user):
    """获取24小时心率数据"""
    try:
        # 获取24小时心率记录
        heart_rate_records = HealthRecord.get_24h_heart_rate(current_user["phone_number"])
        
        # 格式化数据
        formatted_records = []
        for record in heart_rate_records:
            # 格式化时间戳
            timestamp = record["timestamp"]
            if isinstance(timestamp, datetime):
                timestamp_str = timestamp.strftime("%Y-%m-%d %H:%M:%S")
            else:
                timestamp_str = str(timestamp)
                
            formatted_records.append({
                "value": record["value"],
                "timestamp": timestamp_str
            })
        
        return jsonify({
            "success": True,
            "data": formatted_records,
            "timezone": "GMT+8"  # 显式指定时区
        }), 200
    
    except Exception as e:
        logger.error(f"获取24小时心率数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

@health_bp.route('/heart_rate/compare_yesterday', methods=['GET'])
@token_required
def compare_yesterday_heart_rate(current_user):
    """与昨日心率对比"""
    try:
        # 获取今日24小时心率记录
        today_records = HealthRecord.get_24h_heart_rate(current_user["phone_number"])
        
        # 获取昨日心率记录
        yesterday_records = HealthRecord.get_yesterday_heart_rate(current_user["phone_number"])
        
        # 计算平均值对比
        today_avg = sum(record["value"] for record in today_records) / len(today_records) if today_records else 0
        yesterday_avg = sum(record["value"] for record in yesterday_records) / len(yesterday_records) if yesterday_records else 0
        
        # 计算变化百分比
        percent_change = ((today_avg - yesterday_avg) / yesterday_avg * 100) if yesterday_avg else 0
        
        return jsonify({
            "success": True,
            "data": {
                "today_avg": round(today_avg, 1),
                "yesterday_avg": round(yesterday_avg, 1),
                "percent_change": round(percent_change, 1),
                "is_higher": today_avg > yesterday_avg,
                "is_lower": today_avg < yesterday_avg,
                "is_same": today_avg == yesterday_avg
            },
            "timezone": "GMT+8"  # 显式指定时区
        }), 200
    
    except Exception as e:
        logger.error(f"心率对比出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500

# 健康数据同步接口
@health_bp.route('/sync', methods=['GET'])
@token_required
def sync_health_data(current_user):
    """同步健康数据给子女"""
    try:
        # 获取请求参数
        record_type = request.args.get('type')  # 可选参数，指定记录类型
        limit = request.args.get('limit', default=20, type=int)
        
        # 获取相关用户的健康记录
        records = HealthRecord.get_related_records(
            current_user["phone_number"],
            record_type=record_type,
            limit=limit
        )
        
        # 格式化数据
        formatted_records = []
        for record in records:
            # 格式化时间戳
            timestamp = record["timestamp"]
            if isinstance(timestamp, datetime):
                timestamp_str = timestamp.strftime("%Y-%m-%d %H:%M:%S")
            else:
                timestamp_str = str(timestamp)
                
            formatted_record = {
                "user_phone": record["user_phone"],
                "record_type": record["record_type"],
                "value": record["value"],
                "timestamp": timestamp_str
            }
            formatted_records.append(formatted_record)
        
        return jsonify({
            "success": True,
            "data": formatted_records,
            "timezone": "GMT+8"  # 显式指定时区
        }), 200
    
    except Exception as e:
        logger.error(f"同步健康数据出错: {str(e)}")
        return jsonify({"success": False, "message": f"服务器错误: {str(e)}"}), 500 