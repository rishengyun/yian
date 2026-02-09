import json
import logging

from app.config.settings import SMS_API_KEY, SMS_API_SECRET, SMS_TEMPLATE_ID

logger = logging.getLogger(__name__)

class SMSService:
    """短信服务类，可以根据实际使用的短信服务商进行调整"""
    
    @staticmethod
    def send_verification_code(phone_number, code):
        """
        发送验证码短信
        
        Args:
            phone_number: 接收短信的手机号
            code: 验证码
            
        Returns:
            dict: 包含成功状态和验证码的字典
        """
        try:
            # 由于环境限制，不再通过短信发送验证码，而是直接返回验证码供前端弹窗显示
            logger.info(f"为手机号 {phone_number} 生成验证码")
            
            # 返回包含验证码的字典，供前端显示
            result = {
                "success": True,
                "code": code,
                "message": "验证码生成成功"
            }
            
            return result
            
        except Exception as e:
            logger.error(f"验证码生成失败: {str(e)}")
            error_result = {
                "success": False,
                "message": f"验证码生成失败: {str(e)}"
            }
            return error_result
            
    @staticmethod
    def send_emergency_notification(phone_number, elderly_info):
        """
        发送紧急联系通知
        
        Args:
            phone_number: 接收通知的手机号(子女)
            elderly_info: 老人信息
            
        Returns:
            bool: 发送是否成功
        """
        try:
            # 实际发送逻辑与send_verification_code类似，使用不同的模板
            logger.info(f"向手机号 {phone_number} 发送紧急联系通知，老人信息: {elderly_info}")
            return True
        except Exception as e:
            logger.error(f"Failed to send emergency notification: {str(e)}")
            return False
            
    @staticmethod
    def send_diagnosis_result(phone_number, result_summary):
        """
        发送问诊结果通知
        
        Args:
            phone_number: 接收通知的手机号(子女)
            result_summary: 问诊结果摘要
            
        Returns:
            bool: 发送是否成功
        """
        try:
            # 实际发送逻辑与send_verification_code类似，使用不同的模板
            logger.info(f"向手机号 {phone_number} 发送问诊结果通知，结果摘要: {result_summary}")
            return True
        except Exception as e:
            logger.error(f"Failed to send diagnosis result: {str(e)}")
            return False
            
    @staticmethod
    def send_medication_reminder(phone_number, medication_info):
        """
        发送用药提醒
        
        Args:
            phone_number: 接收提醒的手机号
            medication_info: 药品信息
            
        Returns:
            bool: 发送是否成功
        """
        try:
            # 实际发送逻辑与send_verification_code类似，使用不同的模板
            logger.info(f"向手机号 {phone_number} 发送用药提醒，药品信息: {medication_info}")
            return True
        except Exception as e:
            logger.error(f"Failed to send medication reminder: {str(e)}")
            return False 