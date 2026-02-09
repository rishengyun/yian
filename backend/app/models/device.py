from datetime import datetime

from bson import ObjectId
from pymongo import MongoClient
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
device_collection: Collection = db.get_collection("devices")

class Device:
    def __init__(self, user_phone, device_token, platform, device_info=None):
        self.user_phone = user_phone  # 用户手机号
        self.device_token = device_token  # 设备推送令牌
        self.platform = platform  # 平台（ios/android/web）
        self.device_info = device_info or {}  # 设备信息（型号、系统版本等）
        self.last_active = datetime.utcnow()  # 最后活跃时间
        self.created_at = datetime.utcnow()  # 创建时间
        self.updated_at = datetime.utcnow()  # 更新时间
    
    def to_dict(self):
        return {
            "user_phone": self.user_phone,
            "device_token": self.device_token,
            "platform": self.platform,
            "device_info": self.device_info,
            "last_active": self.last_active,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }
    
    @staticmethod
    def from_dict(data):
        device = Device(
            user_phone=data.get("user_phone"),
            device_token=data.get("device_token"),
            platform=data.get("platform"),
            device_info=data.get("device_info", {})
        )
        device.last_active = data.get("last_active", datetime.utcnow())
        device.created_at = data.get("created_at", datetime.utcnow())
        device.updated_at = data.get("updated_at", datetime.utcnow())
        
        # 确保_id字段可用
        if "_id" in data:
            device._id = data["_id"]
        
        return device
    
    def save(self):
        """保存设备记录到数据库"""
        device_data = self.to_dict()
        
        # 查找是否已有该设备记录
        existing = device_collection.find_one({
            "user_phone": self.user_phone,
            "device_token": self.device_token
        })
        
        if existing:
            # 更新现有记录
            device_data["updated_at"] = datetime.utcnow()
            device_data["last_active"] = datetime.utcnow()
            device_collection.update_one(
                {"_id": existing["_id"]},
                {"$set": device_data}
            )
            return existing["_id"]
        else:
            # 创建新记录
            result = device_collection.insert_one(device_data)
            self._id = result.inserted_id
            return result.inserted_id
    
    def update_last_active(self):
        """更新设备最后活跃时间"""
        if hasattr(self, "_id"):
            self.last_active = datetime.utcnow()
            self.updated_at = datetime.utcnow()
            device_collection.update_one(
                {"_id": self._id},
                {"$set": {
                    "last_active": self.last_active,
                    "updated_at": self.updated_at
                }}
            )
            return True
        return False
    
    def delete(self):
        """删除设备记录"""
        if hasattr(self, "_id"):
            device_collection.delete_one({"_id": self._id})
            return True
        return False
    
    @staticmethod
    def find_by_id(device_id):
        """根据ID查找设备记录"""
        try:
            data = device_collection.find_one({"_id": ObjectId(device_id)})
            if data:
                return Device.from_dict(data)
        except Exception:
            pass
        return None
    
    @staticmethod
    def find_by_user_and_token(user_phone, device_token):
        """根据用户手机和设备令牌查找设备记录"""
        data = device_collection.find_one({
            "user_phone": user_phone,
            "device_token": device_token
        })
        if data:
            return Device.from_dict(data)
        return None
    
    @staticmethod
    def find_devices_by_user(user_phone):
        """查找用户的所有设备记录"""
        cursor = device_collection.find({"user_phone": user_phone})
        devices = []
        for data in cursor:
            devices.append(Device.from_dict(data))
        return devices
    
    @staticmethod
    def get_token_by_user(user_phone):
        """获取用户最近活跃的设备令牌"""
        device = device_collection.find_one(
            {"user_phone": user_phone},
            sort=[("last_active", -1)]
        )
        return device["device_token"] if device else None 