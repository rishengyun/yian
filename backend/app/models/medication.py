import base64
from datetime import datetime, date

from bson import ObjectId
from pymongo import MongoClient, DESCENDING
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
medication_collection: Collection = db.get_collection("medications")

class Medication:
    def __init__(self, user_phone, medication_name, dosage, unit, times, 
                 start_date, end_date, image_url=None, image_data=None):
        self.user_phone = user_phone  # 用户手机号
        self.medication_name = medication_name  # 药品名称
        self.dosage = dosage  # 用量
        self.unit = unit  # 单位
        self.times = times  # 每日用药时间列表，格式：["08:00", "12:00", "18:00"]
        self.start_date = start_date  # 开始日期
        self.end_date = end_date  # 结束日期
        self.image_url = image_url  # 药品图片URL（可选）
        self.image_data = image_data  # 药品图片二进制数据（base64编码）
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        self.medication_taken = {}  # 用药状态记录 {"日期_时间": True/False}
    
    def to_dict(self):
        return {
            "user_phone": self.user_phone,
            "medication_name": self.medication_name,
            "dosage": self.dosage,
            "unit": self.unit,
            "times": self.times,
            "start_date": self.start_date,
            "end_date": self.end_date,
            "image_url": self.image_url,
            "image_data": self.image_data,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "medication_taken": self.medication_taken
        }
    
    @staticmethod
    def from_dict(data):
        medication = Medication(
            user_phone=data.get("user_phone"),
            medication_name=data.get("medication_name"),
            dosage=data.get("dosage"),
            unit=data.get("unit"),
            times=data.get("times", []),
            start_date=data.get("start_date"),
            end_date=data.get("end_date"),
            image_url=data.get("image_url"),
            image_data=data.get("image_data")
        )
        medication.created_at = data.get("created_at", datetime.utcnow())
        medication.updated_at = data.get("updated_at", datetime.utcnow())
        medication.medication_taken = data.get("medication_taken", {})
        
        # 确保_id字段可用
        if "_id" in data:
            medication._id = data["_id"]
            
        return medication
    
    def save(self):
        """保存用药提醒到数据库"""
        medication_data = self.to_dict()
        
        if hasattr(self, "_id"):
            # 更新现有记录
            medication_data["updated_at"] = datetime.utcnow()
            medication_collection.update_one(
                {"_id": self._id},
                {"$set": medication_data}
            )
            return self._id
        else:
            # 创建新记录
            result = medication_collection.insert_one(medication_data)
            self._id = result.inserted_id
            return result.inserted_id
    
    def update_status(self, date_str, time_str, status):
        """更新用药状态"""
        key = f"{date_str}_{time_str}"
        self.medication_taken[key] = status
        self.updated_at = datetime.utcnow()
        self.save()
        
        # 通知提醒管理器状态变更
        try:
            from app.utils.medication_reminder import reminder_manager
            reminder_manager.medication_status_changed(self, date_str, time_str, status)
        except ImportError:
            pass  # 如果提醒管理器未初始化，则忽略
            
        return True
    
    def set_image(self, image_data, encode=True):
        """设置药品图片数据
        
        Args:
            image_data: 图片二进制数据或base64字符串
            encode: 是否需要base64编码，默认为True
        """
        if encode and image_data:
            # 检查是否已经是base64编码
            try:
                # 尝试解码看是否是有效的base64
                base64.b64decode(image_data)
                # 如果没有异常，说明已经是base64字符串
                if isinstance(image_data, bytes):
                    self.image_data = image_data.decode('utf-8')
                else:
                    self.image_data = image_data
            except:
                # 不是有效的base64，需要编码
                if isinstance(image_data, str):
                    # 已经是字符串但不是base64，可能是错误的输入
                    return False
                # 将二进制数据编码为base64字符串
                self.image_data = base64.b64encode(image_data).decode('utf-8')
        else:
            self.image_data = image_data
        
        self.updated_at = datetime.utcnow()
        return True
    
    def get_image(self, decode=True):
        """获取药品图片数据
        
        Args:
            decode: 是否需要base64解码，默认为True
            
        Returns:
            解码后的图片二进制数据(decode=True)或base64字符串(decode=False)
        """
        if not self.image_data:
            return None
        
        if decode:
            try:
                # 将base64字符串解码为二进制数据
                return base64.b64decode(self.image_data)
            except:
                return None
        else:
            return self.image_data
    
    def delete(self):
        """删除用药提醒"""
        if hasattr(self, "_id"):
            medication_collection.delete_one({"_id": self._id})
            return True
        return False
    
    @staticmethod
    def find_by_id(medication_id):
        """根据ID查找用药提醒"""
        try:
            data = medication_collection.find_one({"_id": ObjectId(medication_id)})
            if data:
                return Medication.from_dict(data)
        except Exception:
            pass
        return None
    
    @staticmethod
    def find_by_user(user_phone):
        """查找用户的所有用药提醒"""
        cursor = medication_collection.find({"user_phone": user_phone}).sort("created_at", DESCENDING)
        medications = []
        for data in cursor:
            medications.append(Medication.from_dict(data))
        return medications
    
    @staticmethod
    def find_by_date(user_phone, date_str):
        """查找用户某天的用药提醒"""
        # 查找start_date <= date_str <= end_date的记录
        cursor = medication_collection.find({
            "user_phone": user_phone,
            "start_date": {"$lte": date_str},
            "end_date": {"$gte": date_str}
        })
        medications = []
        for data in cursor:
            medications.append(Medication.from_dict(data))
        return medications
    
    @staticmethod
    def find_pending_reminders(current_time_str, minutes_ahead=30):
        """查找即将到期的用药提醒，用于发送提醒"""
        # 此方法实际使用场景中需要结合定时任务来调用
        # 简化版实现，实际使用时需要根据具体的时间处理逻辑调整
        today = date.today().strftime("%Y-%m-%d")
        cursor = medication_collection.find({
            "start_date": {"$lte": today},
            "end_date": {"$gte": today}
        })
        
        pending_reminders = []
        for data in cursor:
            medication = Medication.from_dict(data)
            # 此处需要实现更复杂的时间比较逻辑来确定是否需要发送提醒
            # 简化版仅作示例
            for time in medication.times:
                key = f"{today}_{time}"
                if key not in medication.medication_taken:
                    pending_reminders.append({
                        "medication": medication,
                        "reminder_time": time
                    })
                    
        return pending_reminders 