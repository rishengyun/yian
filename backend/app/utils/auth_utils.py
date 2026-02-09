import base64
import hashlib
import logging
import random
import string
import time
from io import BytesIO

import jwt
import redis
from PIL import Image, ImageDraw, ImageFont

from app.config.settings import (
    JWT_SECRET,
    JWT_ALGORITHM,
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
    SMS_CODE_EXPIRE_SECONDS,
    CAPTCHA_WIDTH,
    CAPTCHA_HEIGHT,
    CAPTCHA_LENGTH,
    CAPTCHA_EXPIRE_SECONDS,
    MIN_PASSWORD_LENGTH,
    REQUIRE_SPECIAL_CHAR,
    REQUIRE_UPPERCASE,
    REQUIRE_LOWERCASE,
    REQUIRE_DIGIT
)

logger = logging.getLogger(__name__)

# 创建一个内存存储，在Redis不可用时使用
in_memory_storage = {}

# Redis连接
try:
    redis_client = redis.Redis(host='localhost', port=6379, db=0, socket_connect_timeout=2)
    # 测试连接
    redis_client.ping()
    redis_available = True
    logger.info("成功连接到Redis服务")
except (redis.ConnectionError, redis.exceptions.ConnectionError) as e:
    redis_available = False
    logger.warning(f"无法连接到Redis服务: {str(e)}，将使用内存存储作为备选")
    
    # 创建一个模拟Redis客户端
    class MockRedisClient:
        def setex(self, key, time, value):
            # 在内存中存储，不处理过期时间
            in_memory_storage[key] = value
            return True
            
        def get(self, key):
            # 从内存中获取
            value = in_memory_storage.get(key)
            if value and not isinstance(value, bytes):
                return value.encode('utf-8')  # 模拟Redis返回bytes
            return value
            
        def delete(self, key):
            # 从内存中删除
            if key in in_memory_storage:
                del in_memory_storage[key]
            return True
    
    redis_client = MockRedisClient()

def generate_sms_code():
    """生成6位数字短信验证码"""
    return ''.join(random.choices(string.digits, k=6))

def save_sms_code(phone_number, code):
    """保存短信验证码到Redis并设置过期时间"""
    key = f"sms_code:{phone_number}"
    try:
        redis_client.setex(key, SMS_CODE_EXPIRE_SECONDS, code)
        logger.debug(f"已保存验证码到存储: {phone_number} -> {code}")
    except Exception as e:
        logger.error(f"保存验证码时出错: {str(e)}")
        # 备用方案：保存到内存
        in_memory_storage[key] = code

def verify_sms_code(phone_number, code):
    """验证短信验证码"""
    key = f"sms_code:{phone_number}"
    try:
        saved_code = redis_client.get(key)
        
        if not saved_code:
            # 如果Redis没有，尝试从内存中获取
            if key in in_memory_storage:
                saved_code = in_memory_storage[key]
                if isinstance(saved_code, str):
                    saved_code = saved_code.encode('utf-8')
            else:
                return False  # 验证码不存在或已过期
        
        # 转换为字符串并比较
        if isinstance(saved_code, bytes):
            saved_code = saved_code.decode('utf-8')
            
        if saved_code == code:
            # 验证成功后删除验证码，防止重复使用
            try:
                redis_client.delete(key)
            except:
                pass
            
            # 也从内存中删除
            if key in in_memory_storage:
                del in_memory_storage[key]
                
            return True
        
        return False
    except Exception as e:
        logger.error(f"验证验证码时出错: {str(e)}")
        # 尝试从内存中验证
        if key in in_memory_storage and in_memory_storage[key] == code:
            del in_memory_storage[key]
            return True
        return False

def generate_captcha():
    """生成图形验证码"""
    # 创建图像
    image = Image.new('RGB', (CAPTCHA_WIDTH, CAPTCHA_HEIGHT), color=(255, 255, 255))
    draw = ImageDraw.Draw(image)
    # 可以尝试加载自定义字体，如果失败则使用默认字体
    try:
        font = ImageFont.truetype("arial.ttf", 36)
    except:
        font = ImageFont.load_default()
    
    # 生成随机字符
    chars = ''.join(random.choices(string.ascii_uppercase + string.digits, k=CAPTCHA_LENGTH))
    
    # 绘制字符
    for i, char in enumerate(chars):
        draw.text(
            (i * (CAPTCHA_WIDTH // CAPTCHA_LENGTH) + 10, random.randint(5, 15)),
            char,
            font=font,
            fill=(random.randint(0, 100), random.randint(0, 100), random.randint(0, 100))
        )
    
    # 添加干扰线
    for _ in range(5):
        draw.line(
            (
                random.randint(0, CAPTCHA_WIDTH),
                random.randint(0, CAPTCHA_HEIGHT),
                random.randint(0, CAPTCHA_WIDTH),
                random.randint(0, CAPTCHA_HEIGHT)
            ),
            fill=(random.randint(100, 200), random.randint(100, 200), random.randint(100, 200)),
            width=1
        )
    
    # 图像转为base64字符串
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    # 生成唯一ID
    captcha_id = hashlib.md5(f"{time.time()}{chars}".encode()).hexdigest()
    
    # 保存验证码
    try:
        redis_client.setex(f"captcha:{captcha_id}", CAPTCHA_EXPIRE_SECONDS, chars)
    except Exception as e:
        logger.error(f"保存验证码时出错: {str(e)}")
        # 备用方案：保存到内存
        in_memory_storage[f"captcha:{captcha_id}"] = chars
    
    return {
        "captcha_id": captcha_id,
        "image": f"data:image/png;base64,{img_str}"
    }

def verify_captcha(captcha_id, captcha_code):
    """验证图形验证码"""
    key = f"captcha:{captcha_id}"
    try:
        saved_code = redis_client.get(key)
        
        if not saved_code:
            # 如果Redis没有，尝试从内存中获取
            if key in in_memory_storage:
                saved_code = in_memory_storage[key]
                if isinstance(saved_code, str):
                    saved_code = saved_code.encode('utf-8')
            else:
                return False  # 验证码不存在或已过期
        
        # 转换为字符串并比较（不区分大小写）
        if isinstance(saved_code, bytes):
            saved_code = saved_code.decode('utf-8')
            
        if saved_code.lower() == captcha_code.lower():
            # 验证成功后删除验证码，防止重复使用
            try:
                redis_client.delete(key)
            except:
                pass
                
            # 也从内存中删除
            if key in in_memory_storage:
                del in_memory_storage[key]
                
            return True
        
        return False
    except Exception as e:
        logger.error(f"验证验证码时出错: {str(e)}")
        # 尝试从内存中验证
        if key in in_memory_storage and in_memory_storage[key].lower() == captcha_code.lower():
            del in_memory_storage[key]
            return True
        return False

def hash_password(password):
    """使用SHA-256哈希密码"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(plain_password, hashed_password):
    """验证密码"""
    return hash_password(plain_password) == hashed_password

def check_password_strength(password):
    """检查密码强度"""
    if len(password) < MIN_PASSWORD_LENGTH:
        return False, f"密码长度必须至少为{MIN_PASSWORD_LENGTH}个字符"
    
    if REQUIRE_UPPERCASE and not any(c.isupper() for c in password):
        return False, "密码必须包含至少一个大写字母"
    
    if REQUIRE_LOWERCASE and not any(c.islower() for c in password):
        return False, "密码必须包含至少一个小写字母"
    
    if REQUIRE_DIGIT and not any(c.isdigit() for c in password):
        return False, "密码必须包含至少一个数字"
    
    if REQUIRE_SPECIAL_CHAR and not any(c in "!@#$%^&*()-_=+[]{}|;:,.<>?/" for c in password):
        return False, "密码必须包含至少一个特殊字符"
    
    return True, "密码强度符合要求"

def create_access_token(data, expires_delta=None):
    """创建JWT访问令牌"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = time.time() + expires_delta
    else:
        expire = time.time() + JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def decode_access_token(token):
    """解码访问令牌"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.PyJWTError as e:
        logger.error(f"令牌解码错误: {str(e)}")
        return None

def validate_phone_number(phone_number):
    """验证手机号格式是否正确
    
    中国大陆手机号规则:
    1. 必须是数字
    2. 必须是11位
    3. 必须以1开头
    4. 第二位通常是3-9
    
    Returns:
        tuple: (is_valid, message) 是否有效及错误信息
    """
    if not phone_number:
        return False, "手机号不能为空"
    
    if not isinstance(phone_number, str):
        return False, "手机号必须是字符串"
    
    # 移除可能的空格和连字符
    phone_number = phone_number.strip().replace('-', '').replace(' ', '')
    
    # 验证是否全是数字
    if not phone_number.isdigit():
        return False, "手机号必须全是数字"
    
    # 验证长度
    if len(phone_number) != 11:
        return False, "手机号必须是11位"
    
    # 验证前缀
    if not phone_number.startswith('1'):
        return False, "手机号必须以1开头"
    
    # 验证第二位
    if phone_number[1] not in '3456789':
        return False, "手机号格式不正确"
    
    return True, "手机号格式正确"

# 添加用于API认证的装饰器
from functools import wraps
from flask import request, jsonify, g

def login_required(f):
    """
    认证中间件：验证用户是否已通过认证
    使用装饰器将此函数应用到需要认证的API路由
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # 从Authorization头中获取token
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        
        if not token:
            logger.warning("缺少访问令牌")
            return jsonify({"error": "未授权访问，请登录"}), 401
        
        try:
            # 解码令牌
            payload = decode_access_token(token)
            if payload is None:
                logger.error("令牌解码失败")
                return jsonify({"error": "无效或过期的令牌，请重新登录"}), 401
            
            # 将用户信息保存在g中供后续请求使用
            g.user_phone = payload.get("phone_number")
            g.user_role = payload.get("role")
            
            # 继续处理请求
            return f(*args, **kwargs)
            
        except Exception as e:
            logger.error(f"令牌验证失败: {str(e)}")
            return jsonify({"error": "无效或过期的令牌，请重新登录"}), 401
            
    return decorated

def role_required(allowed_roles):
    """
    角色验证中间件：验证用户是否具有特定角色
    使用装饰器将此函数应用到需要特定角色的API路由
    :param allowed_roles: 允许访问的角色列表
    """
    def decorator(f):
        @wraps(f)
        @login_required
        def decorated_function(*args, **kwargs):
            if g.user_role not in allowed_roles:
                logger.warning(f"用户角色权限不足: {g.user_role} 尝试访问仅限 {allowed_roles} 的资源")
                return jsonify({"error": "权限不足，无法访问此资源"}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator 