import logging
import re
from datetime import datetime

logger = logging.getLogger(__name__)

def validate_phone_number(phone_number):
    """验证手机号格式"""
    if not phone_number:
        return False
    
    # 中国大陆手机号格式验证
    pattern = r'^1[3-9]\d{9}$'
    return bool(re.match(pattern, phone_number))

def validate_password_strength(password):
    """验证密码强度"""
    if not password or len(password) < 8:
        return False, "密码长度至少为8位"
    
    # 检查是否包含数字
    if not re.search(r'\d', password):
        return False, "密码必须包含数字"
    
    # 检查是否包含字母
    if not re.search(r'[a-zA-Z]', password):
        return False, "密码必须包含字母"
    
    # 检查是否包含特殊字符
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False, "密码必须包含特殊字符"
    
    return True, "密码强度合格"

def validate_health_data(data, data_type):
    """验证健康数据的格式"""
    if not data:
        logger.warning("健康数据为空")
        return False
    
    try:
        if data_type == 'blood_pressure':
            # 验证血压数据格式
            if 'systolic' not in data or 'diastolic' not in data:
                logger.warning("血压数据缺少收缩压或舒张压字段")
                return False
            
            systolic = int(data['systolic'])
            diastolic = int(data['diastolic'])
            
            # 血压范围验证（常规医学范围）
            if not (70 <= systolic <= 250) or not (40 <= diastolic <= 150):
                logger.warning(f"血压数据超出合理范围: 收缩压={systolic}, 舒张压={diastolic}")
                return False
            
            # 确保收缩压大于舒张压
            if systolic <= diastolic:
                logger.warning(f"收缩压应大于舒张压: 收缩压={systolic}, 舒张压={diastolic}")
                return False
                
        elif data_type == 'blood_sugar':
            # 验证血糖数据格式
            if 'value' not in data:
                logger.warning("血糖数据缺少value字段")
                return False
            
            value = float(data['value'])
            
            # 血糖范围验证（单位：mmol/L，常规医学范围）
            if not (2.0 <= value <= 30.0):
                logger.warning(f"血糖数据超出合理范围: {value}")
                return False
                
        elif data_type == 'heart_rate':
            # 验证心率数据格式
            if 'value' not in data:
                logger.warning("心率数据缺少value字段")
                return False
            
            value = int(data['value'])
            
            # 心率范围验证（常规医学范围）
            if not (30 <= value <= 220):
                logger.warning(f"心率数据超出合理范围: {value}")
                return False
                
        else:
            logger.warning(f"未知的健康数据类型: {data_type}")
            return False
            
        return True
        
    except (ValueError, TypeError) as e:
        logger.error(f"健康数据格式错误: {str(e)}")
        return False

def validate_date_format(date_str):
    """验证日期格式（YYYY-MM-DD）"""
    if not date_str:
        return False
    
    # 正则表达式验证日期格式
    pattern = r'^\d{4}-\d{2}-\d{2}$'
    if not re.match(pattern, date_str):
        return False
    
    # 进一步验证日期的有效性
    try:
        year, month, day = map(int, date_str.split('-'))
        
        # 检查月份范围
        if not (1 <= month <= 12):
            return False
        
        # 检查日期范围（简化版本，不考虑闰年等复杂情况）
        if month in [4, 6, 9, 11] and day > 30:
            return False
        elif month == 2 and day > 29:  # 简化处理2月
            return False
        elif day > 31:
            return False
        
        # 使用datetime进一步验证
        datetime.strptime(date_str, '%Y-%m-%d')
        return True
    except ValueError:
        return False

def validate_time_format(time_str):
    """验证时间格式（HH:MM）"""
    if not time_str:
        return False
    
    # 正则表达式验证时间格式
    pattern = r'^([01]\d|2[0-3]):([0-5]\d)$'
    if not re.match(pattern, time_str):
        return False
    
    # 进一步验证时间的有效性
    try:
        hours, minutes = map(int, time_str.split(':'))
        
        # 检查小时和分钟范围
        if not (0 <= hours <= 23):
            return False
        if not (0 <= minutes <= 59):
            return False
        
        return True
    except ValueError:
        return False 