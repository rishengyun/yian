import logging
from functools import wraps

from flask import request, jsonify

from app.utils.auth_utils import decode_access_token

logger = logging.getLogger(__name__)

def token_required(f):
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
            return jsonify({"success": False, "message": "未授权访问，请登录"}), 401
        
        try:
            # 解码令牌
            payload = decode_access_token(token)
            if payload is None:
                logger.error("令牌解码失败")
                return jsonify({"success": False, "message": "无效或过期的令牌，请重新登录"}), 401
            
            # 直接使用payload作为用户信息
            current_user = payload
            
            # 将当前用户信息传递给被装饰的函数
            return f(current_user, *args, **kwargs)
            
        except Exception as e:
            logger.error(f"令牌验证失败: {str(e)}")
            return jsonify({"success": False, "message": "无效或过期的令牌，请重新登录"}), 401
            
    return decorated 