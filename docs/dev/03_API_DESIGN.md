# API 设计

## 总原则
Base URL：`/api`。认证：`Authorization: Bearer <access_token>`。默认 JSON，文件上传使用 `multipart/form-data`。

分页响应：
```json
{"items":[],"total":0,"page":1,"page_size":20}
```

错误响应：
```json
{"detail":"Human readable error message","code":"ERROR_CODE"}
```

## Auth
```http
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

注册 Request：
```json
{"username":"theo","email":"theo@example.com","password":"12345678"}
```

登录 Response：
```json
{"access_token":"jwt-token","token_type":"bearer","user":{"id":1,"username":"theo","email":"theo@example.com","role":"user"}}
```

## Users
```http
GET   /api/users?page=1&page_size=20
PATCH /api/users/{user_id}/role
```
权限：admin。角色只允许 `user`、`admin`。

## Courses
```http
GET    /api/courses?page=1&page_size=20
POST   /api/courses
GET    /api/courses/{course_id}
PATCH  /api/courses/{course_id}
DELETE /api/courses/{course_id}
```
查询 authenticated，写入 admin。

课程详情包含 `resource_count`、`node_count`、`relation_count`。

## Resources
```http
POST   /api/courses/{course_id}/resources
GET    /api/courses/{course_id}/resources?page=1&page_size=20
GET    /api/resources/{resource_id}
DELETE /api/resources/{resource_id}
```
上传权限：admin。允许 `txt/docx/pdf`。上传后解析文本并写入 `resource_segments`。

## Extraction
```http
POST /api/resources/{resource_id}/extract
GET  /api/extraction-tasks/{task_id}
GET  /api/courses/{course_id}/extraction-tasks?page=1&page_size=20
```

`POST /extract` 使用 FastAPI BackgroundTasks，立即返回：
```json
{"id":1,"course_id":1,"resource_id":1,"mode":"hybrid","status":"running","candidate_node_count":0,"candidate_relation_count":0}
```

前端轮询任务详情直到 `completed` 或 `failed`。

## Review
全部 admin。

候选节点：
```http
GET  /api/extraction-tasks/{task_id}/candidate-nodes?status=pending&page=1&page_size=50
POST /api/candidate-nodes/{candidate_id}/accept
POST /api/candidate-nodes/{candidate_id}/accept-with-edit
POST /api/candidate-nodes/{candidate_id}/reject
```

候选关系：
```http
GET  /api/extraction-tasks/{task_id}/candidate-relations?status=pending&page=1&page_size=50
POST /api/candidate-relations/{candidate_id}/accept
POST /api/candidate-relations/{candidate_id}/accept-with-edit
POST /api/candidate-relations/{candidate_id}/reject
```

批量确认：
```http
POST /api/extraction-tasks/{task_id}/bulk-accept
```
Request：
```json
{"min_confidence":0.85,"include_nodes":true,"include_relations":true}
```
Response：
```json
{"accepted_nodes":8,"accepted_relations":10,"failed_nodes":[{"candidate_id":12,"reason":"Duplicate node"}],"failed_relations":[]}
```

关系确认时如果自动创建节点，Response 必须返回：
```json
{"candidate_id":1,"status":"accepted","final_relation_id":20,"auto_created_nodes":[{"id":11,"name":"监督学习","type":"概念"}]}
```

## Knowledge Nodes
```http
GET    /api/courses/{course_id}/nodes?page=1&page_size=50
POST   /api/courses/{course_id}/nodes
GET    /api/nodes/{node_id}
PATCH  /api/nodes/{node_id}
DELETE /api/nodes/{node_id}
```
删除节点会删除相关关系，前端必须二次提示。

## Knowledge Relations
```http
GET    /api/courses/{course_id}/relations?page=1&page_size=100
POST   /api/courses/{course_id}/relations
PATCH  /api/relations/{relation_id}
DELETE /api/relations/{relation_id}
```
规则：两端节点必须同课程，source != target，同课程相同 source/target/type 不重复。

## Graph
```http
GET /api/courses/{course_id}/graph
GET /api/nodes/{node_id}/neighbors
GET /api/nodes/{node_id}/learning-path?max_depth=5
```
Graph Response：
```json
{
  "nodes":[{"id":"node-1","node_id":1,"label":"机器学习","type":"概念","chapter":"机器学习基础","description":"..."}],
  "edges":[{"id":"edge-1","relation_id":1,"source":"node-1","target":"node-2","label":"包含关系","relation_type":"包含关系"}]
}
```

## Search
```http
GET  /api/courses/{course_id}/search?keyword=神经网络
POST /api/courses/{course_id}/search/intent
```
Intent Response 只允许：
```json
{"intent":"prerequisite_search","keyword":"神经网络","results":[{"node_id":3,"name":"梯度下降","type":"算法","relation_type":"前置关系"}]}
```
禁止返回 `answer/message/assistant_response` 等 Chatbot 文本。

## 权限总表
- user：读课程、读资源、看图谱、搜索、学习路径。
- admin：所有 user 权限 + 创建/编辑/删除、上传、抽取、Review、角色管理。
