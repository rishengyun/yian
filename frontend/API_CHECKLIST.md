# API接口检查清单

## 1. 注册登录模块
### 1.1 注册相关
- [x] 设置个人资料与密码 (registerStep2)
- [x] 设置用户角色并关联亲属手机号 (registerStep3)
- [x] 验证手机号 (registerStep1)
- [x] 发送短信验证码 (sendSmsCode)
- [x] 获取图形验证码 (getCaptcha)

### 1.2 登录相关
- [x] 短信验证码登录 (loginWithSms)
- [x] 密码登录 (loginWithPassword)

## 2. 健康档案模块
### 2.1 血压数据
- [x] 更新血压数据 (updateBloodPressure)
- [x] 获取血压数据 (getBloodPressure)

### 2.2 血糖数据
- [x] 更新血糖数据 (updateBloodGlucose)
- [x] 获取血糖趋势 (getBloodGlucoseTrend)

### 2.3 心率数据
- [x] 更新心率数据 (updateHeartRate)
- [x] 获取24小时心率 (getDayHeartRate)
- [x] 与昨日心率对比 (getHeartRateComparison)

### 2.4 数据同步
- [x] 同步健康数据给子女 (syncHealthData)

## 3. 历史记录模块
### 3.1 问诊记录
- [x] 获取问诊记录列表 (getConsultationHistory)
- [x] 获取问诊详情 (getConsultationDetail)
- [x] 获取AI诊断总结 (getAIDiagnosis)
- [x] 获取问诊对话详情 (getConsultationMessages)

### 3.2 数据同步
- [x] 同步历史记录 (syncHistory)
- [x] 获取关联老人列表 (getLinkedElderly)
- [x] 获取指定老人的历史记录 (getElderlyHistory)
- [x] 同步指定老人的历史记录 (syncElderlyHistory)

## 4. 个人资料模块
- [x] 获取个人资料 (getProfile)
- [x] 更新个人资料 (updateProfile)
- [x] 上传头像 (uploadAvatar)

## 5. 家庭成员模块
- [x] 获取家庭成员列表 (getFamilyMembers)
- [x] 获取家庭成员头像 (getFamilyMemberAvatar)
- [x] 添加家庭成员 (addFamilyMember)
- [x] 移除家庭成员 (removeFamilyMember)

## 6. 账户安全设置模块
- [x] 修改密码 (updatePassword)

## 7. 紧急联系人模块
- [x] 获取紧急联系人列表 (getEmergencyContacts)
- [x] 添加紧急联系人 (addEmergencyContact)
- [x] 更新紧急联系人 (updateEmergencyContact)
- [x] 删除紧急联系人 (deleteEmergencyContact)

## 8. 用药提醒模块
### 8.1 基础功能
- [x] 添加用药提醒 (addMedication)
- [x] 获取用药提醒列表 (getMedications)
- [x] 更新用药提醒 (updateMedication)
- [x] 删除用药提醒 (deleteMedication)

### 8.2 药品图片
- [x] 上传药品图片 (uploadImage)
- [x] 获取药品图片 (getMedicationById)

### 8.3 用药状态
- [x] 标记用药状态 (recordMedication)
- [x] 获取日期用药提醒 (getDailyMedications)

### 8.4 数据同步
- [x] 同步用药提醒数据（老人） (setMedicationReminder)
- [x] 同步用药提醒数据（子女） (getMedicationHistory)

## 9. 视频问诊模块
### 9.1 语音相关
- [x] 上传语音 (uploadVoice)
- [x] 获取语音响应 (getVoiceResponse)

### 9.2 图片相关
- [x] 上传图片 (uploadImage)
- [x] 获取图片响应 (getImageResponse)

### 9.3 问诊总结
- [x] 获取问诊总结 (getConsultationSummary)

## 检查说明
- [ ] 表示未实现或未检查
- [x] 表示已实现并检查通过
- [!] 表示需要特别关注的问题

## 注意事项
1. 所有接口需要检查：
   - 请求参数格式是否正确
   - 响应数据结构是否符合预期
   - 错误处理是否完善
   - 是否需要添加重试机制
