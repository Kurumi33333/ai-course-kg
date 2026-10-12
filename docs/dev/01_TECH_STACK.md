# 技术栈与工程约束

## 前端
- Vue 3
- TypeScript
- Vite
- Vue Router
- Pinia
- Tailwind CSS
- shadcn-vue
- AntV G6
- motion-v
- Axios

当前不依赖 Element Plus、Ant Design Vue、GSAP、anime.js、@formkit/auto-animate 或 @vueuse/motion。DOM 动效以 `motion-v` 为主；只有确需 pin/scrub 或复杂多段时间轴时，才评估 GSAP。

## 后端
- Python
- FastAPI
- SQLAlchemy 2.x 或 SQLModel，二选一，不混用
- Pydantic
- SQLite
- Redis (optional course-graph response cache; falls back to SQLite when unavailable)
- JWT + bcrypt
- python-docx
- pypdf
- OpenAI-compatible LLM Client

## 不使用
Neo4j、Milvus、Elasticsearch、Celery、Kafka、复杂微服务。MVP 使用 FastAPI BackgroundTasks 处理抽取任务。

## 动画规则
`motion-v` 是 DOM 动效主库，但不是所有交互都需要动画。按 `frontend/src/design/motion-guidelines.md` 判断场景；普通按钮、导航和弹层不默认添加 spring、bounce、stagger 或缩放。简单颜色过渡可用 CSS。详细规则以仓库根 `AGENTS.md` 和 Motion 场景规范为准。

## 后端目录
```txt
backend/app/
  main.py
  core/{config.py,database.py,security.py,deps.py,time.py}
  api/{auth.py,users.py,courses.py,resources.py,extraction.py,review.py,nodes.py,relations.py,graph.py,search.py,error_handlers.py}
  models/{user.py,course.py,resource.py,extraction.py,knowledge.py}
  contracts/{common.py,auth.py,user.py,course.py,resource.py,extraction.py,knowledge.py,graph.py,search.py}
  domain/{constants.py,errors.py,knowledge_rules.py,statuses.py}
  services/{auth_service.py,user_service.py,course_service.py,resource_service.py,extraction_service.py,review_queries.py,review_decisions.py,review_types.py,knowledge_service.py,knowledge_persistence.py,graph_service.py,search_service.py,query.py}
  ai/{llm_client.py,prompts.py,prompt_builder.py,local_rules.py,validators.py,normalizer.py,extraction_pipeline.py,json_utils.py,types.py}
  utils/{file_parser.py,text_splitter.py}
  tasks.py
```

## 环境变量
```env
APP_NAME=知序 · 课程知识图谱工作台
ENV=development
DATABASE_URL=sqlite:///./course_kg.db
JWT_SECRET_KEY=change-me
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
REDIS_URL=redis://localhost:6379/0
GRAPH_CACHE_TTL_SECONDS=30
UPLOAD_DIR=uploads
MAX_UPLOAD_SIZE_MB=20
LLM_ENABLED=true
LLM_BASE_URL=
LLM_API_KEY=
LLM_MODEL=
LLM_TEMPERATURE=0.2
LLM_MAX_TOKENS=4096
```

前端：
```env
VITE_API_BASE_URL=http://localhost:8000/api
```
