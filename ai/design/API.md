# 图文问诊
## POST /api/v1/image
上传图片和各种描述文本进行医疗问诊

### Request Body
```json
{
    "image": File,
    "symptoms": [str],
    "pain_level": int,
    "duration": str,
    "description": str,
    
    "consultation_id": str | null(for new consultation)
}
```

### Response
```json
{
    "consultation_id": str,
    "timestamp": datetime
}
```

## POST /api/v1/image/summary
返回某一次问诊当前的总结

### Request Body
```json
{
    "consultation_id": str
}
```

### Response
```json
{
    "text_response": str,
    
    "consultation_id": str,
    "timestamp": datetime
}
```

# 语音问诊
## POST /api/v1/voice
上传语音进行医疗问诊

### Request Body
```json
{
    "audio": FilePath,
    "need_audio_response": bool,
    
    "consultation_id": str | null(for new consultation)
}
```

### Response
```json
{
    "text_response": str,
    "audio_response": FilePath | null,
    
    "consultation_id": str,
    "timestamp": datetime
}
```

## POST /api/v1/voice/summary
返回某一次问诊当前的总结

### Request Body
```json
{
    "consultation_id": str
}
```

### Response
```json
{
    "text_response": str,
    
    "consultation_id": str,
    "timestamp": datetime
}
```

# 视频问诊
## POST /api/v1/video
上传语音进行医疗问诊，AI可以要求拍摄图片

### Request Body
```json
{
    "audio": FilePath,
    "need_audio_response": bool,
    
    "consultation_id": str | null(for new consultation)
}
```

### Response
```json
{
    "text_response": str,
    "audio_response": FilePath | null,
    "need_shot_one_image": bool,
    
    "consultation_id": str,
    "timestamp": datetime
}
```

## POST /api/v1/video/image
上传图片进行医疗问诊，满足AI的要求，AI可以继续要求拍摄图片

### Request Body
```json
{
    "image": FilePath,
    "need_audio_response": bool,
    
    "consultation_id": str
}
```

### Response
```json
{
    "text_response": str,
    "audio_response": FilePath | null,
    "need_shot_one_image": bool,
    
    "consultation_id": str,
    "timestamp": datetime
}
```

## POST /api/v1/video/summary
返回某一次问诊当前的总结

### Request Body
```json
{
    "consultation_id": str
}
```

### Response
```json
{
    "text_response": str,
    
    "consultation_id": str,
    "timestamp": datetime
}
```
