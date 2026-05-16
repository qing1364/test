# Dify 智能体落地框架

本项目把 Dify 导出的工作流作为 AI 能力层，把客户长期使用所需的登录、权限、额度、任务、文件、日志和运维放在业务系统里。

## Runtime

- Web 后台：Next.js App Router
- 数据库：PostgreSQL + Prisma
- 队列：Redis + BullMQ
- 文件：S3 兼容对象存储，开发环境可回退到 `storage/uploads`
- AI 执行：服务端调用 Dify `/files/upload`、`/workflows/run` 和 `/chat-messages`

## Local Setup

1. 复制 `.env.example` 为 `.env` 并填入 Dify API Key。
2. 启动依赖：`docker compose up -d`
3. 初始化数据库：`npm run prisma:migrate`
4. 初始化演示账号：`npm run seed`
5. 启动 Web：`npm run dev`
6. 另开终端启动 Worker：`npm run worker`

演示账号：

- 邮箱：`admin@example.com`
- 密码：`Admin123456!`

## Workflow Governance

根目录的 `服装上身.yml` 是 Dify 导出的工作流 DSL 备份。生产环境每次修改 Dify 工作流后，应同步导出新 yml，并更新 `DIFY_WORKFLOW_VERSION`。

当前代码默认调用服装工作流输入变量：

- `fuzhuang`：图片文件变量

当前代码默认读取工作流输出：

- `图片` 或输出数组中的首个图片文件
- `视频链接` 或 `video_url`

电商客服对话流使用：

- Dify 应用类型：`advanced-chat`
- 平台入口：`/agents/customer-service`
- 服务端接口：`POST /api/agents/customer-service/chat`
- Dify 接口：`POST /chat-messages`

## Production Notes

- 不要把 `DIFY_API_KEY` 放到浏览器、前端环境变量或客户端日志里。
- 建议生产环境使用 S3/OSS/COS，并配置 30 天生命周期清理。
- 如果单个 Dify 工作流经常超过网关超时，把“生成图片”和“生成视频查询”拆成两个业务 Worker 阶段。
- 管理员额度调整 API 只允许 `PLATFORM_ADMIN` 角色访问。
