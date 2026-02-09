import logging
import threading
import time
from datetime import datetime, timedelta

from app.config.settings import (
    MEDICATION_REMINDER_AHEAD_MINUTES,
    MEDICATION_REMINDER_INTERVAL_MINUTES
)
from app.models.device import Device
from app.models.medication import Medication
from app.models.user import User, FamilyRelationship
from app.utils.push_service import push_service

logger = logging.getLogger(__name__)

# 存储需要提醒的用药信息的内存缓存
# key格式: f"{medication_id}_{date_str}_{time_str}"
# value格式: {
#   "medication": Medication对象,
#   "scheduled_time": 预定用药时间（datetime）,
#   "last_reminder_time": 最后一次提醒时间（datetime）,
#   "remind_count": 已提醒次数,
#   "is_taken": 是否已服药
# }
reminder_cache = {}

class MedicationReminderManager:
    """用药提醒管理器"""
    
    def __init__(self):
        self.running = False
        self.thread = None
    
    def start(self):
        """启动提醒任务"""
        if self.running:
            return
        
        self.running = True
        self.thread = threading.Thread(target=self._reminder_loop, daemon=True)
        self.thread.start()
        logger.info("用药提醒任务已启动")
    
    def stop(self):
        """停止提醒任务"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=1.0)
            logger.info("用药提醒任务已停止")
    
    def _reminder_loop(self):
        """提醒任务主循环"""
        while self.running:
            try:
                current_time = datetime.now()
                self._update_reminder_cache(current_time)
                self._process_reminders(current_time)
                
                # 每分钟检查一次
                time.sleep(60)
            except Exception as e:
                logger.error(f"用药提醒任务异常: {str(e)}")
                time.sleep(60)  # 发生异常后等待一分钟再继续
    
    def _update_reminder_cache(self, current_time):
        """更新提醒缓存"""
        today = current_time.strftime("%Y-%m-%d")
        
        # 计算需要查询的时间范围
        end_time = current_time + timedelta(minutes=MEDICATION_REMINDER_AHEAD_MINUTES + 10)
        
        # 从数据库获取今天的所有用药提醒
        all_medications = Medication.find_by_date(today, today)
        
        # 更新缓存
        for medication in all_medications:
            for time_str in medication.times:
                # 解析时间字符串
                hour, minute = map(int, time_str.split(':'))
                scheduled_time = datetime(
                    current_time.year, 
                    current_time.month, 
                    current_time.day,
                    hour, 
                    minute
                )
                
                # 如果已经过了今天的服药时间+1小时，则跳过
                if scheduled_time + timedelta(hours=1) < current_time:
                    continue
                
                # 如果服药时间还未到提醒时间，则跳过
                # 只缓存即将到提醒时间的用药记录
                if scheduled_time - timedelta(minutes=MEDICATION_REMINDER_AHEAD_MINUTES) > end_time:
                    continue
                
                # 检查是否已经服药
                status_key = f"{today}_{time_str}"
                is_taken = medication.medication_taken.get(status_key, False)
                
                # 生成缓存键
                cache_key = f"{str(medication._id)}_{today}_{time_str}"
                
                # 更新或添加到缓存
                if cache_key in reminder_cache:
                    # 更新已有记录的服药状态
                    reminder_cache[cache_key]["is_taken"] = is_taken
                else:
                    # 添加新记录到缓存
                    reminder_cache[cache_key] = {
                        "medication": medication,
                        "scheduled_time": scheduled_time,
                        "last_reminder_time": None,
                        "remind_count": 0,
                        "is_taken": is_taken
                    }
        
        # 清理过期的缓存项
        expired_keys = []
        for key, item in reminder_cache.items():
            # 如果已服药或者时间已过期超过1小时，则清理
            if (item["is_taken"] or 
                item["scheduled_time"] + timedelta(hours=1) < current_time):
                expired_keys.append(key)
        
        for key in expired_keys:
            del reminder_cache[key]
    
    def _process_reminders(self, current_time):
        """处理需要发送的提醒"""
        for key, item in reminder_cache.items():
            medication = item["medication"]
            scheduled_time = item["scheduled_time"]
            is_taken = item["is_taken"]
            
            # 如果已经服药，则跳过
            if is_taken:
                continue
            
            # 计算提醒时间
            reminder_time = scheduled_time - timedelta(minutes=MEDICATION_REMINDER_AHEAD_MINUTES)
            
            # 如果还未到提醒时间，则跳过
            if current_time < reminder_time:
                continue
            
            last_reminder_time = item["last_reminder_time"]
            
            # 首次提醒或达到提醒间隔
            if (last_reminder_time is None or 
                current_time - last_reminder_time >= timedelta(minutes=MEDICATION_REMINDER_INTERVAL_MINUTES)):
                
                # 向老人发送提醒
                self._send_reminder_to_elderly(medication, scheduled_time, item)
                
                # 如果已经超过了计划服药时间，则向子女发送提醒
                if current_time > scheduled_time:
                    self._send_alert_to_children(medication, scheduled_time)
                
                # 更新最后提醒时间和提醒次数
                item["last_reminder_time"] = current_time
                item["remind_count"] += 1
    
    def _send_reminder_to_elderly(self, medication, scheduled_time, item):
        """向老人发送用药提醒"""
        user_phone = medication.user_phone
        time_str = scheduled_time.strftime("%H:%M")
        
        # 获取老人的设备令牌
        device_token = Device.get_token_by_user(user_phone)
        if not device_token:
            logger.warning(f"用户 {user_phone} 没有注册设备，无法发送用药提醒")
            return
        
        # 发送提醒
        success = push_service.send_medication_reminder(
            device_token, medication, time_str
        )
        
        if success:
            logger.info(f"向用户 {user_phone} 发送用药提醒成功，药品: {medication.medication_name}，时间: {time_str}")
        else:
            logger.error(f"向用户 {user_phone} 发送用药提醒失败")
    
    def _send_alert_to_children(self, medication, scheduled_time):
        """向子女发送老人未服药提醒"""
        elderly_phone = medication.user_phone
        time_str = scheduled_time.strftime("%H:%M")
        
        # 获取老人的信息
        elderly = User.find_by_phone(elderly_phone)
        if not elderly:
            logger.warning(f"找不到用户信息: {elderly_phone}，无法发送子女提醒")
            return
        
        # 获取关联的子女手机号
        child_phones = FamilyRelationship.find_family_members(elderly_phone, "elderly")
        if not child_phones:
            logger.warning(f"用户 {elderly_phone} 没有关联的子女账号")
            return
        
        # 向每个子女发送提醒
        for child_phone in child_phones:
            device_token = Device.get_token_by_user(child_phone)
            if not device_token:
                logger.warning(f"子女用户 {child_phone} 没有注册设备，无法发送提醒")
                continue
            
            success = push_service.send_medication_missed_alert(
                device_token, 
                elderly.name, 
                medication.medication_name, 
                time_str
            )
            
            if success:
                logger.info(f"向子女用户 {child_phone} 发送老人未服药提醒成功")
            else:
                logger.error(f"向子女用户 {child_phone} 发送老人未服药提醒失败")
    
    def medication_status_changed(self, medication, date_str, time_str, status):
        """处理用药状态变更"""
        # 生成缓存键
        cache_key = f"{str(medication._id)}_{date_str}_{time_str}"
        
        if cache_key in reminder_cache:
            reminder_cache[cache_key]["is_taken"] = status
            
            # 如果已服药，则向子女发送通知
            if status:
                self._notify_children_medication_taken(medication, date_str, time_str)
    
    def _notify_children_medication_taken(self, medication, date_str, time_str):
        """向子女发送老人已服药通知"""
        elderly_phone = medication.user_phone
        
        # 获取老人的信息
        elderly = User.find_by_phone(elderly_phone)
        if not elderly:
            logger.warning(f"找不到用户信息: {elderly_phone}，无法发送子女通知")
            return
        
        # 获取关联的子女手机号
        child_phones = FamilyRelationship.find_family_members(elderly_phone, "elderly")
        if not child_phones:
            logger.warning(f"用户 {elderly_phone} 没有关联的子女账号")
            return
        
        # 向每个子女发送通知
        for child_phone in child_phones:
            device_token = Device.get_token_by_user(child_phone)
            if not device_token:
                logger.warning(f"子女用户 {child_phone} 没有注册设备，无法发送通知")
                continue
            
            success = push_service.send_medication_taken_notice(
                device_token, 
                elderly.name, 
                medication.medication_name, 
                time_str
            )
            
            if success:
                logger.info(f"向子女用户 {child_phone} 发送老人已服药通知成功")
            else:
                logger.error(f"向子女用户 {child_phone} 发送老人已服药通知失败")

# 创建单例实例
reminder_manager = MedicationReminderManager() 