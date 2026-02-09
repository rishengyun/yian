# Yian Space (颐安空间)

**全流程 AI 智慧医养平台**

Yian Space 是一个专为老年护理设计的综合解决方案，利用先进的 AI 技术赋能养老服务。它将智能问诊、用药管理和健康数据追踪集成到一个统一的平台中，促进了老年人与其家庭成员之间的无缝沟通。

## 🌟 核心功能

### 1. AI 智能问诊
- **多模态问诊**：支持文字、语音和视频问诊。
- **图像分析**：上传症状图片进行 AI 辅助分析。
- **AI 记忆**：记录问诊历史，提供连续性关怀。
- **健康报告**：自动生成问诊报告和健康评分。
- **家庭同步**：问诊结果实时同步给家庭成员。

### 2. 用药管理
- **智能提醒**：定时推送用药提醒。
- **服药打卡**：老人服药后打卡确认。
- **异常预警**：未按时服药时通知子女。
- **历史记录**：完整的用药历史和打卡记录。

### 3. 健康数据管理
- **每日记录**：轻松录入每日健康数据。
- **数据可视化**：直观的图表展示健康趋势。
- **家庭共享**：子女可实时查看健康数据。
- **异常提醒**：健康数据异常时自动预警。

## 🏗 技术栈

### 前端 (用户 App)
- **框架**: [React Native](https://reactnative.dev/) + [Expo](https://expo.dev/)
- **语言**: TypeScript
- **状态管理**: Redux Toolkit
- **UI 组件**: Expo 兼容组件库

### 后端 (核心服务)
- **框架**: [Flask](https://flask.palletsprojects.com/) (Python)
- **数据库**: MongoDB
- **认证**: JWT

### AI 服务 (智能层)
- **框架**: [FastAPI](https://fastapi.tiangolo.com/) (Python)
- **核心逻辑**: LangChain, OpenAI
- **能力**: 图像处理, 语音识别, 大模型集成

## 🚀 快速开始

### 前置准备
- [Node.js](https://nodejs.org/) (LTS 版本)
- [Python](https://www.python.org/) 3.10+
- [MongoDB](https://www.mongodb.com/) (本地或 Atlas)
- [Expo Go](https://expo.dev/client) 手机应用

---

### 1. 后端服务配置

```bash
cd backend

# 创建虚拟环境（可选但推荐）
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
# 复制 .env.example 为 .env 并填入 MongoDB URI 和 API 密钥
cp .env.example .env

# 运行服务
python app.py
```

### 2. AI 服务配置

```bash
cd ai

# 创建虚拟环境（可选但推荐）
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 安装依赖 (使用 uv 或 pip)
# 如果使用 uv (推荐，速度更快):
pip install uv
uv sync
# 或者使用普通 pip:
pip install .

# 配置环境变量
# 创建 .env 文件并填入必要的 API 密钥 (如 OPENAI_API_KEY)

# 运行服务
uvicorn src.main:app --reload --port 8000
```

### 3. 前端应用配置

```bash
cd frontend

# 安装依赖
npm install

# 启动 Expo 开发服务器
npx expo start
```

使用手机上的 **Expo Go** 应用扫描二维码即可运行。

## 📂 项目结构

- `frontend/`: Expo React Native 应用程序源代码。
- `backend/`: 基于 Flask 的 API 服务器，处理用户数据和业务逻辑。
- `ai/`: 专用于 AI 功能（问诊、分析）的 FastAPI 微服务。