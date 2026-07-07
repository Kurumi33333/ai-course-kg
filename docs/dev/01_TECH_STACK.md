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

不得引入 Element Plus、Ant Design Vue、GSAP、anime.js、@formkit/auto-animate、@vueuse/motion。

## 后端
- Python
- FastAPI
- SQLAlchemy 2.x 或 SQLModel，二选一，不混用
- Pydantic
- MySQL
- JWT + bcrypt
- python-docx
- pypdf
- OpenAI-compatible LLM Client

## 不使用
Neo4j、Milvus、Redis、Elasticsearch、Celery、Kafka、复杂微服务。MVP 使用 FastAPI BackgroundTasks 处理抽取任务。

## 动画硬规则
motion-v 是唯一主动画库。页面、卡片、Dialog、Sheet、列表变化、按钮 press 都必须用 motion-v 或封装组件。Tailwind transition 只允许用于颜色、边框、focus 等轻量变化。按钮 press 不允许用 `active:scale-*`。

## 后端目录
```txt
backend/app/
  main.py
  core/{config.py,database.py,security.py,deps.py,errors.py}
  api/{auth.py,users.py,courses.py,resources.py,extraction.py,review.py,nodes.py,relations.py,graph.py,search.py}
  models/{user.py,course.py,resource.py,extraction.py,knowledge.py}
  schemas/{common.py,auth.py,user.py,course.py,resource.py,extraction.py,review.py,knowledge.py,graph.py,search.py}
  services/{auth_service.py,user_service.py,course_service.py,resource_service.py,extraction_service.py,review_service.py,knowledge_service.py,graph_service.py,search_service.py}
  ai/{llm_client.py,prompts.py,prompt_builder.py,local_rules.py,validators.py,normalizer.py,extraction_pipeline.py}
  utils/{file_parser.py,text_splitter.py}
```

## 环境变量
```env
APP_NAME=AI Course Knowledge Graph
ENV=development
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/course_kg
JWT_SECRET_KEY=change-me
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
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
