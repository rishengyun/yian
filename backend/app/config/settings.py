import os

from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# MongoDB连接设置
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/")

# SMS服务设置
SMS_API_KEY = os.getenv("SMS_API_KEY", "")
SMS_API_SECRET = os.getenv("SMS_API_SECRET", "")
SMS_TEMPLATE_ID = os.getenv("SMS_TEMPLATE_ID", "")

# JWT设置
JWT_SECRET = os.getenv("JWT_SECRET", "your-secret-key")
JWT_ALGORITHM = "HS256"
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24小时

# 验证码设置
SMS_CODE_EXPIRE_SECONDS = 300  # 短信验证码有效期5分钟
CAPTCHA_WIDTH = 160
CAPTCHA_HEIGHT = 60
CAPTCHA_LENGTH = 4
CAPTCHA_EXPIRE_SECONDS = 300  # 图形验证码有效期5分钟

# 密码强度设置
MIN_PASSWORD_LENGTH = 8
REQUIRE_SPECIAL_CHAR = True
REQUIRE_UPPERCASE = True
REQUIRE_LOWERCASE = True
REQUIRE_DIGIT = True

# 用药提醒设置
MEDICATION_REMINDER_AHEAD_MINUTES = 30  # 用药前提前30分钟发送提醒
MEDICATION_REMINDER_INTERVAL_MINUTES = 10  # 每10分钟发送一次提醒

# 文件上传设置
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
# 添加调试日志，打印UPLOAD_FOLDER的值
print(f"UPLOAD_FOLDER配置路径: {UPLOAD_FOLDER}")
print(f"UPLOAD_FOLDER路径是否存在: {os.path.exists(UPLOAD_FOLDER)}")
MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 限制上传文件大小为16MB

# AI API设置
# 修改为实际的AI服务地址，确保不包含结尾的斜杠
AI_API_BASE_URL = os.getenv("AI_API_BASE_URL", "http://localhost:8000") 