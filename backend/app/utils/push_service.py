import logging

logger = logging.getLogger(__name__)

class DummyPushService:
    """
    空的推送服务实现，替代个推服务
    该功能已被移除，仅保留接口以兼容现有代码
    """
    
    def __init__(self):
        logger.info("初始化推送服务（功能已禁用）")
    
    def _single_push(self, cid, title, content, payload=None):
        """模拟向单个用户推送消息"""
        logger.info(f"推送消息已禁用 - 标题: {title}, 内容: {content}")
        return True
    
    def send_medication_reminder(self, cid, medication, time_str):
        """模拟发送用药提醒消息"""
        title = "用药提醒"
        content = f"请记得按时服用 {medication.medication_name} {medication.dosage}{medication.unit}，服药时间: {time_str}"
        logger.info(f"用药提醒已禁用 - {content}")
        return True
    
    def send_medication_taken_notice(self, cid, elderly_name, medication_name, time_str):
        """模拟发送老人已服药通知给子女"""
        title = "服药通知"
        content = f"{elderly_name}已于{time_str}服用了{medication_name}"
        logger.info(f"服药通知已禁用 - {content}")
        return True
    
    def send_medication_missed_alert(self, cid, elderly_name, medication_name, time_str):
        """模拟发送老人未服药提醒给子女"""
        title = "服药提醒"
        content = f"{elderly_name}似乎忘记服用{medication_name}了，原定服药时间为{time_str}"
        logger.info(f"未服药提醒已禁用 - {content}")
        return True

# 创建单例实例
push_service = DummyPushService() 