from datetime import datetime, timedelta

from bson import ObjectId
from pymongo import MongoClient, DESCENDING
from pymongo.collection import Collection

from app.config.settings import MONGODB_URI
from app.models.user import User, FamilyRelationship

client = MongoClient(MONGODB_URI)
db = client.get_database("ai_medical_app")
diagnosis_history_collection: Collection = db.get_collection("diagnosis_history")
consultations_collection: Collection = db.get_collection("consultations")

def to_china_timezone(utc_time):
    """将UTC时间转换为中国时区（GMT+8）"""
    if isinstance(utc_time, datetime):
        return utc_time + timedelta(hours=8)
    return utc_time

class DiagnosisHistory:
    def __init__(self, user_phone, diagnosis_type, symptoms, diagnosis_result, 
                 dialog_content, summary, timestamp=None, _id=None):
        """
        初始化问诊历史记录
        :param user_phone: 用户手机号
        :param diagnosis_type: 问诊类型 (text_image, voice, video)
        :param symptoms: 症状描述 
        :param diagnosis_result: 诊断结果
        :param dialog_content: 对话内容
        :param summary: 问诊总结
        :param timestamp: 问诊时间
        :param _id: 记录ID
        """
        self.user_phone = user_phone
        self.diagnosis_type = diagnosis_type
        self.symptoms = symptoms
        self.diagnosis_result = diagnosis_result
        self.dialog_content = dialog_content
        self.summary = summary
        self.timestamp = to_china_timezone(timestamp or datetime.utcnow())
        self._id = _id
        
    def to_dict(self):
        """转换为字典格式"""
        return {
            "user_phone": self.user_phone,
            "diagnosis_type": self.diagnosis_type,
            "symptoms": self.symptoms,
            "diagnosis_result": self.diagnosis_result,
            "dialog_content": self.dialog_content,
            "summary": self.summary,
            "timestamp": self.timestamp,
            "_id": str(self._id) if self._id else None
        }
    
    @staticmethod
    def from_dict(data):
        """从字典创建对象"""
        return DiagnosisHistory(
            user_phone=data["user_phone"],
            diagnosis_type=data["diagnosis_type"],
            symptoms=data["symptoms"],
            diagnosis_result=data["diagnosis_result"],
            dialog_content=data["dialog_content"],
            summary=data["summary"],
            timestamp=data.get("timestamp", to_china_timezone(datetime.utcnow())),
            _id=data.get("_id")
        )
    
    def save(self):
        """保存问诊历史记录到数据库"""
        data = {
            "user_phone": self.user_phone,
            "diagnosis_type": self.diagnosis_type,
            "symptoms": self.symptoms,
            "diagnosis_result": self.diagnosis_result,
            "dialog_content": self.dialog_content,
            "summary": self.summary,
            "timestamp": self.timestamp
        }
        result = diagnosis_history_collection.insert_one(data)
        self._id = result.inserted_id
        return result.inserted_id
    
    @staticmethod
    def get_consultation_records(user_phone, limit=20, skip=0):
        """
        从consultations集合中获取已完成的问诊记录，并转换为历史记录格式
        :param user_phone: 用户手机号
        :param limit: 限制记录数量
        :param skip: 跳过记录数量
        :return: 转换后的历史记录列表
        """
        try:
            # 查询已完成的问诊记录
            completed_consultations = consultations_collection.find(
                {
                    "user_phone": user_phone,
                    "status": "completed"
                },
                sort=[("updated_at", DESCENDING)]
            ).skip(skip).limit(limit)
            
            # 将consultation记录转换为历史记录格式
            history_records = []
            for consultation in completed_consultations:
                # 检查此记录是否已经在历史记录中存在
                existing_record = diagnosis_history_collection.find_one({
                    "user_phone": user_phone,
                    "diagnosis_result.consultation_id": str(consultation["_id"])
                })
                
                if not existing_record:
                    # 准备诊断结果数据
                    diagnosis_result = {
                        "consultation_id": str(consultation["_id"]),
                        "score": consultation.get("diagnosis_score", 0),
                        "summary": consultation.get("summary", ""),
                        "symptom_analysis": consultation.get("symptom_analysis", ""),
                        "medication_advice": consultation.get("medication_advice", ""),
                        "lifestyle_advice": consultation.get("lifestyle_advice", ""),
                        "health_tips": consultation.get("health_tips", "")
                    }
                    
                    # 构建历史记录
                    history_record = {
                        "user_phone": consultation["user_phone"],
                        "diagnosis_type": consultation["consultation_type"],
                        "symptoms": consultation.get("symptoms", []),
                        "diagnosis_result": diagnosis_result,
                        "dialog_content": consultation.get("messages", []),
                        "summary": consultation.get("summary", ""),
                        "timestamp": consultation.get("updated_at", datetime.utcnow())
                    }
                    
                    # 添加到结果列表
                    history_records.append(history_record)
                    
                    # 同时保存到历史记录集合中，以便下次直接查询
                    diagnosis_history_collection.insert_one(history_record)
            
            return history_records
        except Exception as e:
            print(f"获取问诊记录失败: {str(e)}")
            return []
    
    @staticmethod
    def get_history_list(user_phone, limit=20, skip=0):
        """获取用户问诊历史列表"""
        # 从历史记录集合获取记录
        records = list(diagnosis_history_collection.find(
            {"user_phone": user_phone},
            sort=[("timestamp", DESCENDING)]
        ).skip(skip).limit(limit))
        
        # 如果记录数量不足，从consultations集合中获取补充
        if len(records) < limit:
            consultation_records = DiagnosisHistory.get_consultation_records(
                user_phone, 
                limit=limit - len(records), 
                skip=0
            )
            
            # 合并记录
            records.extend(consultation_records)
            
            # 按时间重新排序
            records.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
        
        return records
    
    @staticmethod
    def get_history_detail(history_id):
        """根据ID获取问诊历史详情"""
        try:
            record = diagnosis_history_collection.find_one({"_id": ObjectId(history_id)})
            return record
        except:
            return None
    
    @staticmethod
    def get_history_summary(history_id):
        """获取问诊历史AI诊断总结"""
        try:
            record = diagnosis_history_collection.find_one(
                {"_id": ObjectId(history_id)},
                {"summary": 1}
            )
            return record.get("summary") if record else None
        except:
            return None
    
    @staticmethod
    def get_history_dialog(history_id):
        """获取问诊对话详情"""
        try:
            record = diagnosis_history_collection.find_one(
                {"_id": ObjectId(history_id)},
                {"dialog_content": 1}
            )
            return record.get("dialog_content") if record else None
        except:
            return None
    
    @staticmethod
    def get_related_history(user_phone, limit=20):
        """获取相关用户的问诊历史用于同步给子女"""
        # 查找用户角色
        user = User.find_by_phone(user_phone)
        if not user:
            return []
        
        # 如果是子女角色，获取关联的老人电话号码
        related_phones = FamilyRelationship.find_family_members(user_phone, user.role)
        
        # 如果是老人角色则仅返回自己的记录
        if not related_phones:
            related_phones = [user_phone]
        
        # 查询条件
        query = {"user_phone": {"$in": related_phones}}
            
        # 获取记录
        records = diagnosis_history_collection.find(
            query,
            sort=[("timestamp", DESCENDING)]
        ).limit(limit)
        
        records_list = list(records)
        
        # 如果记录数量不足，从consultations集合中获取补充
        if len(records_list) < limit:
            for phone in related_phones:
                consultation_records = DiagnosisHistory.get_consultation_records(
                    phone,
                    limit=limit - len(records_list),
                    skip=0
                )
                records_list.extend(consultation_records)
            
            # 按时间重新排序
            records_list.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
            
            # 如果超出限制，截断
            if len(records_list) > limit:
                records_list = records_list[:limit]
        
        return records_list
        
    @staticmethod
    def get_related_elderly(user_phone):
        """获取子女关联的所有老人信息"""
        user = User.find_by_phone(user_phone)
        if not user or user.role != "child":
            return []
            
        # 获取关联的老人电话号码
        elderly_phones = FamilyRelationship.find_family_members(user_phone, user.role)
        if not elderly_phones:
            return []
            
        # 获取老人详细信息
        elderly_info = []
        for phone in elderly_phones:
            elderly_user = User.find_by_phone(phone)
            if elderly_user:
                elderly_info.append({
                    "phone_number": elderly_user.phone_number,
                    "name": elderly_user.name,
                    "avatar": elderly_user.avatar
                })
                
        return elderly_info 