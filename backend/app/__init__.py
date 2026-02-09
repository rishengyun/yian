import logging

from flask import Flask
from flask_cors import CORS

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

def create_app():
    app = Flask(__name__)
    CORS(app)  # 允许跨域请求
    
    # 注册蓝图
    from app.api.auth import auth_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    
    # 注册健康档案模块蓝图
    from app.api.health import health_bp
    app.register_blueprint(health_bp, url_prefix='/api/health')
    
    # 注册历史记录模块蓝图
    from app.api.history import history_bp
    app.register_blueprint(history_bp, url_prefix='/api/history')
    
    # 注册用户信息模块蓝图
    from app.api.user import user_bp
    app.register_blueprint(user_bp, url_prefix='/api/user')
    
    # 注册用药提醒模块蓝图
    from app.api.medication import medication_bp
    app.register_blueprint(medication_bp, url_prefix='/api/medication')
    
    # 注册诊断模块蓝图
    from app.api.diagnosis import diagnosis_bp
    app.register_blueprint(diagnosis_bp, url_prefix='/api/diagnosis')
    
    # 可以在这里注册其他蓝图
    
    # 启动用药提醒服务
    with app.app_context():
        try:
            from app.utils.medication_reminder import reminder_manager
            reminder_manager.start()
            app.logger.info("用药提醒服务已启动")
        except Exception as e:
            app.logger.error(f"启动用药提醒服务失败: {str(e)}")
    
    return app 