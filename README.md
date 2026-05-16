# Dify 智能体公司落地框架

这是一个围绕 Dify 工作流产品化交付的第一版 Web 后台骨架。客户不会直接接触 Dify 控制台或 API Key，而是通过你的业务后台完成登录、上传、生成、查看结果和下载。

## 已实现

- Next.js Web 后台
- 企业多租户数据模型
- 登录和 Session
- 套餐额度、并发限制、预占/消费/释放
- 文件上传意图接口和本地/S3 存储抽象
- Dify `/files/upload` + `/workflows/run` 服务端封装
- Dify `/chat-messages` 对话流封装
- BullMQ 异步任务 Worker
- 智能体中心、智能体执行页、客户工作台、任务详情、数据分析、平台额度后台
- `服装上身.yml` 工作流版本资产治理说明

## 本地启动

```bash
npm install
docker compose up -d
npm run prisma:migrate
npm run seed
npm run dev
```

另开一个终端启动任务 Worker：

```bash
npm run worker
```

登录账号：

- `admin@example.com`
- `Admin123456!`

## 必填环境变量

复制 `.env.example` 为 `.env`，至少配置：

```bash
DATABASE_URL="postgresql://dify_app:dify_app@localhost:5432/dify_delivery?schema=public"
REDIS_URL="redis://localhost:6379"
DIFY_BASE_URL="https://api.dify.ai/v1"
DIFY_API_KEY="app-xxxx"
DIFY_CLOTHING_TRY_ON_API_KEY="app-xxxx"
DIFY_CUSTOMER_SERVICE_API_KEY="app-xxxx"
SESSION_SECRET="replace-with-a-long-random-string"
```

## 当前工作流约定

当前默认接入根目录的 `服装上身.yml` 对应 Dify 工作流：

- 输入变量：`fuzhuang`
- 输出变量：`图片`、`视频链接`

每次在 Dify 修改并发布工作流后，建议重新导出 yml，并更新 `DIFY_WORKFLOW_VERSION`。

## 智能体入口

- `/agents/clothing-try-on`：服装上身生成，调用 Dify Workflow。
- `/agents/customer-service`：电商客服，调用 Dify Advanced Chat 的 `/chat-messages`。

新增智能体时，优先把 DSL 放入 `dify dsl文件`，再在 `src/lib/agents.ts` 注册智能体元信息。
