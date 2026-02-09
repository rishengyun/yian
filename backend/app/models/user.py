from datetime import datetime

from pymongo import MongoClient
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
users_collection: Collection = db.get_collection("users")
family_relationships_collection: Collection = db.get_collection("family_relationships")

class User:
    def __init__(self, phone_number, password=None, role=None, name=None, avatar=None):
        self.phone_number = phone_number
        self.password = password
        self.role = role  # "elderly" 或 "child"
        self.name = name
        self.avatar = avatar
        self.gender = None  # "male" 或 "female"
        self.birthday = None  # YYYY-MM-DD格式
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        
    def to_dict(self):
        return {
            "phone_number": self.phone_number,
            "password": self.password,
            "role": self.role,
            "name": self.name,
            "avatar": self.avatar,
            "gender": self.gender,
            "birthday": self.birthday,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }
    
    @staticmethod
    def from_dict(data):
        user = User(
            phone_number=data["phone_number"],
            password=data.get("password"),
            role=data.get("role"),
            name=data.get("name"),
            avatar=data.get("avatar")
        )
        user.gender = data.get("gender")
        user.birthday = data.get("birthday")
        user.created_at = data.get("created_at", datetime.utcnow())
        user.updated_at = data.get("updated_at", datetime.utcnow())
        return user
    
    def save(self):
        """保存用户到数据库"""
        user_data = self.to_dict()
        existing_user = users_collection.find_one({"phone_number": self.phone_number})
        
        if existing_user:
            # 更新现有用户
            user_data["updated_at"] = datetime.utcnow()
            users_collection.update_one(
                {"phone_number": self.phone_number},
                {"$set": user_data}
            )
            return existing_user.get("_id")
        else:
            # 创建新用户
            result = users_collection.insert_one(user_data)
            return result.inserted_id
    
    @staticmethod
    def find_by_phone(phone_number):
        """根据手机号查找用户"""
        user_data = users_collection.find_one({"phone_number": phone_number})
        if user_data:
            return User.from_dict(user_data)
        return None
    
    @staticmethod
    def phone_exists(phone_number):
        """检查手机号是否已存在"""
        return users_collection.find_one({"phone_number": phone_number}) is not None


class FamilyRelationship:
    def __init__(self, elderly_phone, child_phone):
        self.elderly_phone = elderly_phone
        self.child_phone = child_phone
        self.created_at = datetime.utcnow()
    
    def to_dict(self):
        return {
            "elderly_phone": self.elderly_phone,
            "child_phone": self.child_phone,
            "created_at": self.created_at
        }
    
    def save(self):
        """保存家庭关系到数据库"""
        data = self.to_dict()
        existing = family_relationships_collection.find_one({
            "elderly_phone": self.elderly_phone,
            "child_phone": self.child_phone
        })
        
        if existing:
            return existing.get("_id")
        else:
            result = family_relationships_collection.insert_one(data)
            return result.inserted_id
    
    @staticmethod
    def find_family_members(phone_number, role):
        """查找用户的家庭成员"""
        if role == "elderly":
            # 查找老人的子女
            relationships = family_relationships_collection.find({"elderly_phone": phone_number})
            return [rel["child_phone"] for rel in relationships]
        else:
            # 查找子女的老人
            relationships = family_relationships_collection.find({"child_phone": phone_number})
            return [rel["elderly_phone"] for rel in relationships] 