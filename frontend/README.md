# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
    npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.



## 核心功能
### 1. AI智能问诊
- 图文问诊：支持上传症状图片进行问诊
- 对话问诊：通过文字对话进行问诊
- 视频问诊：支持视频通话问诊
- AI记忆功能：记录问诊历史，提供连续性服务
- 问诊报告：自动生成问诊报告和健康评分
- 子女同步：问诊结果实时同步给绑定的子女

### 2. 用药管理
- 用药记录：支持老人和子女添加用药信息
- 智能提醒：定时推送用药提醒
- 用药打卡：老人服药后打卡确认
- 异常提醒：未按时服药时通知子女
- 用药历史：记录用药历史和打卡情况

### 3. 健康数据管理
- 数据记录：老人每日上传健康数据
- 数据共享：健康数据实时同步给子女
- 数据可视化：图表展示健康趋势
- 异常预警：健康数据异常时提醒子女

## 页面设计
### 1. 认证相关
- 登录页
  - 手机号+密码+图片验证码登录
  - 手机号+短信验证码登录
- 注册页
  - 手机号验证
  - 设置密码
  - 确认密码

### 2. 主要功能页
- 首页
  - AI问诊入口
  - 快捷功能入口
  - 健康数据概览
- AI问诊页
  - 图文问诊
  - 对话问诊
  - 视频问诊
- 历史记录页
  - 问诊历史列表
  - 问诊详情页（含继续问诊功能）
- 提醒页
  - 日历视图
  - 用药提醒列表
- 用药管理页
  - 添加/编辑用药提醒
  - 用药记录
- 健康数据页
  - 数据录入
  - 数据图表
  - 历史记录
- 我的信息页
  - 个人信息
  - 账号设置
  - 家庭成员管理