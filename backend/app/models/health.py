from datetime import datetime, timedelta

from pymongo import MongoClient, DESCENDING
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
health_records_collection: Collection = db.get_collection("health_records")

def to_china_timezone(utc_time):
    """将UTC时间转换为中国时区（GMT+8）"""
    if isinstance(utc_time, datetime):
        return utc_time + timedelta(hours=8)
    return utc_time

class HealthRecord:
    def __init__(self, user_phone, record_type, value, timestamp=None):
        """
        初始化健康记录
        :param user_phone: 用户手机号
        :param record_type: 记录类型 (blood_pressure, blood_sugar, heart_rate)
        :param value: 记录值，对于血压是字典 {"systolic": 120, "diastolic": 80}
                     对于血糖和心率是数值
        :param timestamp: 记录时间戳
        """
        self.user_phone = user_phone
        self.record_type = record_type
        self.value = value
        # 存储中国时区的时间
        self.timestamp = to_china_timezone(timestamp or datetime.utcnow())
        
    def to_dict(self):
        return {
            "user_phone": self.user_phone,
            "record_type": self.record_type,
            "value": self.value,
            "timestamp": self.timestamp
        }
    
    @staticmethod
    def from_dict(data):
        return HealthRecord(
            user_phone=data["user_phone"],
            record_type=data["record_type"],
            value=data["value"],
            timestamp=data.get("timestamp", to_china_timezone(datetime.utcnow()))
        )
    
    def save(self):
        """保存健康记录到数据库"""
        data = self.to_dict()
        result = health_records_collection.insert_one(data)
        return result.inserted_id
    
    @staticmethod
    def get_latest_blood_pressure(user_phone):
        """获取最新血压数据"""
        record = health_records_collection.find_one(
            {"user_phone": user_phone, "record_type": "blood_pressure"},
            sort=[("timestamp", DESCENDING)]
        )
        return record if record else None
    
    @staticmethod
    def get_blood_sugar_trend(user_phone, days=7):
        """获取血糖趋势数据"""
        from datetime import timedelta
        
        # 使用中国时区的当前时间
        start_date = to_china_timezone(datetime.utcnow()) - timedelta(days=days)
        records = health_records_collection.find(
            {
                "user_phone": user_phone,
                "record_type": "blood_sugar",
                "timestamp": {"$gte": start_date}
            },
            sort=[("timestamp", DESCENDING)]
        )
        return list(records)
    
    @staticmethod
    def get_24h_heart_rate(user_phone):
        """获取24小时心率数据"""
        from datetime import timedelta
        
        # 使用中国时区的当前时间
        start_date = to_china_timezone(datetime.utcnow()) - timedelta(hours=24)
        records = health_records_collection.find(
            {
                "user_phone": user_phone,
                "record_type": "heart_rate",
                "timestamp": {"$gte": start_date}
            },
            sort=[("timestamp", DESCENDING)]
        )
        return list(records)
    
    @staticmethod
    def get_yesterday_heart_rate(user_phone):
        """获取昨日心率数据"""
        from datetime import timedelta
        
        # 使用中国时区的当前时间
        now = to_china_timezone(datetime.utcnow())
        yesterday_start = now - timedelta(days=1)
        yesterday_end = now - timedelta(hours=24)
        
        records = health_records_collection.find(
            {
                "user_phone": user_phone,
                "record_type": "heart_rate",
                "timestamp": {"$gte": yesterday_start, "$lt": yesterday_end}
            },
            sort=[("timestamp", DESCENDING)]
        )
        return list(records)
    
    @staticmethod
    def get_related_records(user_phone, record_type=None, limit=20):
        """获取相关用户的健康记录用于同步"""
        from app.models.user import User, FamilyRelationship
        
        # 查找用户角色
        user = User.find_by_phone(user_phone)
        if not user:
            return []
        
        # 获取相关的电话号码列表
        related_phones = FamilyRelationship.find_family_members(user_phone, user.role)
        related_phones.append(user_phone)  # 包括用户自己
        
        # 查询条件
        query = {"user_phone": {"$in": related_phones}}
        if record_type:
            query["record_type"] = record_type
            
        # 获取记录
        records = health_records_collection.find(
            query,
            sort=[("timestamp", DESCENDING)]
        ).limit(limit)
        
        return list(records) 