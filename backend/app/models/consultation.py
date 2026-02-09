import logging
from datetime import datetime

from bson import ObjectId
from pymongo import MongoClient, DESCENDING
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI
from app.models.user import User, FamilyRelationship

logger = logging.getLogger(__name__)

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
consultations_collection: Collection = db.get_collection("consultations")

class Consultation:
    def __init__(self, user_phone, consultation_type, status="pending", _id=None):
        """
        初始化问诊会话
        :param user_phone: 用户手机号
        :param consultation_type: 问诊类型 (image, voice, video)
        :param status: 问诊状态 (pending, active, completed)
        :param _id: 记录ID
        """
        self.user_phone = user_phone
        self.consultation_type = consultation_type
        self.status = status
        self._id = _id
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        self.messages = []
        self.metadata = {}
        # 图文问诊特定字段
        self.image_path = None
        self.symptoms = []
        self.pain_level = None
        self.duration = None
        self.description = None
        # 结果字段
        self.summary = None
        self.diagnosis_score = None
        self.symptom_analysis = None
        self.medication_advice = None
        self.lifestyle_advice = None
        self.health_tips = None
        
    def to_dict(self):
        """转换为字典格式"""
        return {
            "user_phone": self.user_phone,
            "consultation_type": self.consultation_type,
            "status": self.status,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "messages": self.messages,
            "metadata": self.metadata,
            "image_path": self.image_path,
            "symptoms": self.symptoms,
            "pain_level": self.pain_level,
            "duration": self.duration,
            "description": self.description,
            "summary": self.summary,
            "diagnosis_score": self.diagnosis_score,
            "symptom_analysis": self.symptom_analysis,
            "medication_advice": self.medication_advice,
            "lifestyle_advice": self.lifestyle_advice,
            "health_tips": self.health_tips
        }
    
    @staticmethod
    def from_dict(data):
        """从字典创建对象"""
        consultation = Consultation(
            user_phone=data["user_phone"],
            consultation_type=data["consultation_type"],
            status=data.get("status", "pending"),
            _id=data.get("_id")
        )
        consultation.created_at = data.get("created_at", datetime.utcnow())
        consultation.updated_at = data.get("updated_at", datetime.utcnow())
        consultation.messages = data.get("messages", [])
        consultation.metadata = data.get("metadata", {})
        consultation.image_path = data.get("image_path")
        consultation.symptoms = data.get("symptoms", [])
        consultation.pain_level = data.get("pain_level")
        consultation.duration = data.get("duration")
        consultation.description = data.get("description")
        consultation.summary = data.get("summary")
        consultation.diagnosis_score = data.get("diagnosis_score")
        consultation.symptom_analysis = data.get("symptom_analysis")
        consultation.medication_advice = data.get("medication_advice")
        consultation.lifestyle_advice = data.get("lifestyle_advice")
        consultation.health_tips = data.get("health_tips")
        return consultation
    
    def save(self):
        """保存问诊会话到数据库"""
        data = self.to_dict()
        data["updated_at"] = datetime.utcnow()
        
        if self._id:
            # 更新现有记录
            consultations_collection.update_one(
                {"_id": ObjectId(self._id)},
                {"$set": data}
            )
            return self._id
        else:
            # 创建新记录
            result = consultations_collection.insert_one(data)
            self._id = result.inserted_id
            return result.inserted_id
    
    def add_message(self, role, content, message_type="text"):
        """添加消息到问诊会话"""
        message = {
            "role": role,  # user, assistant
            "content": content,
            "type": message_type,  # text, image
            "timestamp": datetime.utcnow()
        }
        self.messages.append(message)
        return message
    
    def update_image_info(self, image_path, symptoms=None, pain_level=None, duration=None, description=None):
        """更新图文问诊信息"""
        self.image_path = image_path
        if symptoms:
            self.symptoms = symptoms
        if pain_level is not None:
            self.pain_level = pain_level
        if duration:
            self.duration = duration
        if description:
            self.description = description
        self.updated_at = datetime.utcnow()
    
    def complete_consultation(self, summary, diagnosis_score, symptom_analysis=None, 
                              medication_advice=None, lifestyle_advice=None, health_tips=None):
        """完成问诊并设置结果"""
        self.status = "completed"
        self.summary = summary
        self.diagnosis_score = diagnosis_score
        self.symptom_analysis = symptom_analysis
        self.medication_advice = medication_advice
        self.lifestyle_advice = lifestyle_advice
        self.health_tips = health_tips
        self.updated_at = datetime.utcnow()
    
    @staticmethod
    def get_by_id(consultation_id):
        """根据ID获取问诊会话"""
        try:
            record = consultations_collection.find_one({"_id": ObjectId(consultation_id)})
            if record:
                record["_id"] = str(record["_id"])
                return Consultation.from_dict(record)
            return None
        except:
            return None
    
    @staticmethod
    def get_active_consultation(user_phone, consultation_type=None):
        """获取用户活跃的问诊会话"""
        query = {
            "user_phone": user_phone,
            "status": {"$in": ["pending", "active"]}
        }
        if consultation_type:
            query["consultation_type"] = consultation_type
        
        record = consultations_collection.find_one(query, sort=[("created_at", DESCENDING)])
        if record:
            record["_id"] = str(record["_id"])
            return Consultation.from_dict(record)
        return None
    
    @staticmethod
    def get_recent_consultations(user_phone, limit=10):
        """获取用户最近的问诊会话"""
        records = consultations_collection.find(
            {"user_phone": user_phone},
            sort=[("created_at", DESCENDING)]
        ).limit(limit)
        
        result = []
        for record in records:
            record["_id"] = str(record["_id"])
            result.append(Consultation.from_dict(record))
        
        return result
    
    @staticmethod
    def notify_family_members(consultation_id):
        """通知家庭成员问诊结果"""
        consultation = Consultation.get_by_id(consultation_id)
        if not consultation:
            return False
        
        # 获取老人关联的子女
        user = User.find_by_phone(consultation.user_phone)
        if not user or user.role != "elderly":
            return False
        
        # 查找关联的子女
        family_members = FamilyRelationship.find_family_members(consultation.user_phone, "elderly")
        if not family_members:
            return False
        
        # TODO: 实现推送通知给子女的逻辑
        
        return True
    
    @staticmethod
    def check_family_relationship(elderly_phone, child_phone):
        """
        检查两个用户是否有家庭关系
        :param elderly_phone: 老人手机号
        :param child_phone: 子女手机号
        :return: 是否有关系
        """
        try:
            # 先检查老人的关联子女
            elderly = User.find_by_phone(elderly_phone)
            if elderly and elderly.role == "elderly":
                for relation in elderly.family_members:
                    if relation.family_phone == child_phone and relation.relationship_type == "child":
                        return True
            
            # 再检查子女的关联老人
            child = User.find_by_phone(child_phone)
            if child and child.role == "child":
                for relation in child.family_members:
                    if relation.family_phone == elderly_phone and relation.relationship_type == "elderly":
                        return True
            
            return False
        except Exception as e:
            logger.error(f"检查家庭关系失败: {str(e)}")
            return False
    
    @staticmethod
    def get_by_ai_id(ai_consultation_id):
        """
        通过AI服务返回的consultation_id查找会话
        :param ai_consultation_id: AI服务返回的consultation_id
        :return: Consultation对象或None
        """
        try:
            # 首先尝试直接通过ID查找（可能AI返回的ID就是我们的ID）
            consultation = Consultation.get_by_id(ai_consultation_id)
            if consultation:
                return consultation
            
            # 如果找不到，尝试在metadata中查找
            record = consultations_collection.find_one({"metadata.ai_consultation_id": ai_consultation_id})
            if record:
                record["_id"] = str(record["_id"])
                return Consultation.from_dict(record)
            
            return None
        except Exception as e:
            logger.error(f"通过AI ID查询会话失败: {str(e)}")
            return None 