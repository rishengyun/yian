import base64
import logging
import os
import uuid
from datetime import datetime

from werkzeug.utils import secure_filename

from app.config.settings import UPLOAD_FOLDER

logger = logging.getLogger(__name__)

def get_extension(filename):
    """获取文件扩展名"""
    ext = os.path.splitext(filename)[1].lower() if filename else ''
    logger.debug(f"获取文件扩展名: 文件名={filename}, 扩展名={ext}")
    return ext

def allowed_file(filename, allowed_extensions):
    """检查文件类型是否允许"""
    extension = get_extension(filename)
    is_allowed = '.' in filename and extension in allowed_extensions
    logger.debug(f"检查文件类型: 文件名={filename}, 扩展名={extension}, 允许的扩展名={allowed_extensions}, 是否允许={is_allowed}")
    return is_allowed

def save_uploaded_file(file_data, type_folder, is_base64=False):
    """
    保存上传的文件
    :param file_data: 文件对象(werkzeug.FileStorage)或base64编码字符串
    :param type_folder: 文件类型文件夹 (例如 'image', 'voice')
    :param is_base64: 是否为base64编码的文件
    :return: 保存后的文件相对路径或None
    """
    try:
        # 创建目标文件夹
        folder_path = os.path.join(UPLOAD_FOLDER, type_folder)
        os.makedirs(folder_path, exist_ok=True)
        
        # 根据文件类型设置允许的扩展名
        allowed_extensions_dict = {
            'image': {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'},
            'voice': {'.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'},
            'consultation_images': {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'}
        }
        # 使用集合而不是列表，保证与allowed_file函数中的检查方式一致
        allowed_extensions = allowed_extensions_dict.get(type_folder, set())
        logger.debug(f"使用文件类型: {type_folder}, 允许的扩展名: {allowed_extensions}")
        
        if is_base64:
            # 处理base64编码的文件
            # 从base64字符串中提取文件类型和数据
            if ',' in file_data:
                # 形如 "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEA..."
                header, encoded = file_data.split(',', 1)
                # 提取文件类型
                mime_type = header.split(';')[0].split(':')[1] if ';' in header and ':' in header else ''
                extension = '.' + mime_type.split('/')[1] if '/' in mime_type else '.unknown'
            else:
                # 没有header的纯base64字符串
                encoded = file_data
                extension = next(iter(allowed_extensions)) if allowed_extensions else '.unknown'
                
            # 生成文件名
            timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
            random_id = str(uuid.uuid4().hex)[:8]
            filename = f"{type_folder}_{timestamp}_{random_id}{extension}"
            
            # 解码base64并保存文件
            try:
                # 提取实际的base64内容
                if ',' in encoded:
                    # 如果有逗号，说明还有header部分
                    _, encoded = encoded.split(',', 1)
                
                # 确保base64编码字符串长度是4的倍数
                padding = 4 - (len(encoded) % 4) if len(encoded) % 4 != 0 else 0
                if padding:
                    logger.info(f"修复base64编码，添加 {padding} 个填充字符")
                    encoded = encoded + ('=' * padding)
                
                file_path = os.path.join(folder_path, filename)
                with open(file_path, 'wb') as f:
                    f.write(base64.b64decode(encoded))
                logger.info(f"Base64数据保存为文件成功: {file_path}")
                return os.path.join(type_folder, filename)
            except Exception as e:
                logger.error(f"Base64解码或保存文件失败: {str(e)}")
                return None
        else:
            # 处理直接上传的文件对象
            if hasattr(file_data, 'filename'):
                # 是werkzeug.FileStorage对象
                original_filename = file_data.filename
                logger.debug(f"处理上传文件: 原始文件名={original_filename}")
                
                # 检查文件类型
                if not allowed_file(original_filename, allowed_extensions):
                    logger.warning(f"不允许的文件类型: {original_filename}")
                    return None
                    
                # 安全处理文件名
                secure_name = secure_filename(original_filename)
                extension = get_extension(secure_name)
                logger.debug(f"安全处理文件名: 原始={original_filename}, 安全={secure_name}, 扩展名={extension}")
                
                # 生成新文件名（时间戳+随机字符）
                timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
                random_id = str(uuid.uuid4().hex)[:8]
                filename = f"{type_folder}_{timestamp}_{random_id}{extension}"
                
                # 保存文件
                file_path = os.path.join(folder_path, filename)
                file_data.save(file_path)
                logger.debug(f"文件保存成功: {file_path}")
                
                return os.path.join(type_folder, filename)
            else:
                # 不是有效的文件对象
                logger.error("无效的文件对象")
                return None
                
    except Exception as e:
        logger.error(f"保存上传文件时出错: {str(e)}")
        return None

def delete_file(file_path):
    """
    删除文件
    :param file_path: 文件路径
    :return: 是否成功删除
    """
    try:
        # 构建完整路径
        full_path = os.path.join(UPLOAD_FOLDER, file_path)
        if os.path.exists(full_path):
            os.remove(full_path)
            return True
        else:
            logger.warning(f"文件不存在，无法删除: {full_path}")
            return False
    except Exception as e:
        logger.error(f"删除文件出错: {str(e)}")
        return False

def get_file_url(file_path):
    """
    获取文件URL
    :param file_path: 文件相对路径
    :return: 文件URL
    """
    if not file_path:
        return None
    
    # 返回可访问的URL路径
    return f"/uploads/{file_path}"

def is_valid_image(file):
    """
    检查是否是有效的图片文件
    :param file: 文件对象
    :return: 是否是有效图片
    """
    if not file:
        return False
    
    # 检查扩展名 - 与save_uploaded_file中保持一致
    allowed_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'}
    extension = get_extension(file.filename)
    
    logger.debug(f"检查图片有效性: 文件名={file.filename}, 扩展名={extension}, 是否有效={extension in allowed_extensions}")
    return extension in allowed_extensions

def is_valid_audio(file_data, is_base64=False):
    """
    检查是否是有效的音频文件或base64编码的音频
    :param file_data: 文件对象或base64字符串
    :param is_base64: 是否为base64编码
    :return: 是否是有效音频
    """
    # 定义允许的音频扩展名
    allowed_extensions = {'.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'}
    
    if is_base64:
        # 检查base64编码的数据
        if not isinstance(file_data, str):
            return False
            
        # 检查是否是有效的base64数据格式
        try:
            if ',' in file_data:
                # 分离header和数据
                header, _ = file_data.split(',', 1)
                # 检查header中是否包含音频MIME类型
                return 'audio/' in header.lower()
            else:
                # 没有header的纯base64编码，默认接受
                return True
        except Exception:
            return False
    else:
        # 检查文件对象
        if not file_data:
            return False
        
        # 检查扩展名
        extension = get_extension(file_data.filename)
        return extension in allowed_extensions 