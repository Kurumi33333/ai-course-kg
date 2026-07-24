# 数据库设计

## 原则
SQLite 单数据库，实际结构以 SQLAlchemy 模型和 Alembic 迁移为准。MVP 不使用 Neo4j。正式图谱由 `knowledge_nodes` 和 `knowledge_relations` 表表达。AI 结果先进入候选表，Review 后才进入正式表。

下方 DDL 是早期 MySQL 版逻辑结构参考，不作为 SQLite 建表脚本执行。

## 枚举
用户角色：`user`、`admin`。

知识点类型当前数据库直接存中文：`概念`、`算法`、`模型`、`应用`、`章节`。

关系类型当前数据库直接存中文：`包含关系`、`前置关系`、`相关关系`、`应用关系`。

关系方向固定：
- 包含关系：source 包含 target
- 前置关系：source 是 target 的前置知识
- 相关关系：source 与 target 相关
- 应用关系：source 应用于 target

抽取任务状态：`pending`、`running`、`completed`、`failed`。
候选状态：`pending`、`accepted`、`rejected`、`edited`。
抽取模式：`local`、`llm`、`hybrid`。

## 建表顺序
手写 SQL 时建议顺序：`users` -> `courses` -> `course_resources` -> `resource_segments` -> `knowledge_nodes` -> `knowledge_relations` -> `extraction_tasks` -> `extraction_candidate_nodes` -> `extraction_candidate_relations`。

## 核心表

### users
```sql
CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(64) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'user',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
);
```

### courses
```sql
CREATE TABLE courses (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(64) NULL,
  description TEXT NULL,
  cover_url VARCHAR(500) NULL,
  created_by BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_courses_name (name),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### course_resources
```sql
CREATE TABLE course_resources (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  file_type VARCHAR(32) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  parse_status VARCHAR(32) NOT NULL DEFAULT 'pending',
  uploaded_by BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_resources_course_id (course_id),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### resource_segments
```sql
CREATE TABLE resource_segments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL,
  resource_id BIGINT NOT NULL,
  segment_index INT NOT NULL,
  title VARCHAR(255) NULL,
  content MEDIUMTEXT NOT NULL,
  position_label VARCHAR(255) NULL,
  char_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_segments_course_resource (course_id, resource_id),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (resource_id) REFERENCES course_resources(id) ON DELETE CASCADE
);
```

### knowledge_nodes
```sql
CREATE TABLE knowledge_nodes (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(32) NOT NULL,
  chapter VARCHAR(255) NULL,
  description TEXT NULL,
  keywords JSON NULL,
  keywords_text VARCHAR(1000) NULL,
  source_resource_id BIGINT NULL,
  source_candidate_id BIGINT NULL,
  evidence_text TEXT NULL,
  created_by_ai BOOLEAN NOT NULL DEFAULT FALSE,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_nodes_course_name (course_id, name),
  INDEX idx_nodes_course_id (course_id),
  INDEX idx_nodes_type (type),
  INDEX idx_nodes_name (name),
  INDEX idx_nodes_keywords_text (keywords_text),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (source_resource_id) REFERENCES course_resources(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);
```

`keywords` 用于结构化展示，`keywords_text` 用于 LIKE 搜索。

### knowledge_relations
```sql
CREATE TABLE knowledge_relations (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL,
  source_node_id BIGINT NOT NULL,
  target_node_id BIGINT NOT NULL,
  relation_type VARCHAR(32) NOT NULL,
  confidence DECIMAL(5,4) NULL,
  evidence_text TEXT NULL,
  source_resource_id BIGINT NULL,
  source_candidate_id BIGINT NULL,
  created_by_ai BOOLEAN NOT NULL DEFAULT FALSE,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_relations_unique (course_id, source_node_id, target_node_id, relation_type),
  INDEX idx_relations_course_id (course_id),
  INDEX idx_relations_source (source_node_id),
  INDEX idx_relations_target (target_node_id),
  INDEX idx_relations_type (relation_type),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (source_node_id) REFERENCES knowledge_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (target_node_id) REFERENCES knowledge_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (source_resource_id) REFERENCES course_resources(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### extraction_tasks
```sql
CREATE TABLE extraction_tasks (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  course_id BIGINT NOT NULL,
  resource_id BIGINT NOT NULL,
  mode VARCHAR(32) NOT NULL DEFAULT 'hybrid',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  prompt_version VARCHAR(64) NULL,
  model_name VARCHAR(255) NULL,
  created_by BIGINT NULL,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  error_message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tasks_course_id (course_id),
  INDEX idx_tasks_resource_id (resource_id),
  INDEX idx_tasks_status (status),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (resource_id) REFERENCES course_resources(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### extraction_candidate_nodes
```sql
CREATE TABLE extraction_candidate_nodes (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  task_id BIGINT NOT NULL,
  course_id BIGINT NOT NULL,
  resource_id BIGINT NOT NULL,
  source_segment_id BIGINT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(32) NOT NULL,
  chapter VARCHAR(255) NULL,
  description TEXT NULL,
  keywords JSON NULL,
  keywords_text VARCHAR(1000) NULL,
  confidence DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
  evidence_text TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  final_node_id BIGINT NULL,
  reviewed_by BIGINT NULL,
  reviewed_at DATETIME NULL,
  edited_payload JSON NULL,
  review_note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_candidate_nodes_task_id (task_id),
  INDEX idx_candidate_nodes_course_id (course_id),
  INDEX idx_candidate_nodes_status (status),
  INDEX idx_candidate_nodes_name (name),
  FOREIGN KEY (task_id) REFERENCES extraction_tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (resource_id) REFERENCES course_resources(id) ON DELETE CASCADE,
  FOREIGN KEY (source_segment_id) REFERENCES resource_segments(id) ON DELETE SET NULL,
  FOREIGN KEY (final_node_id) REFERENCES knowledge_nodes(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);
```

### extraction_candidate_relations
```sql
CREATE TABLE extraction_candidate_relations (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  task_id BIGINT NOT NULL,
  course_id BIGINT NOT NULL,
  resource_id BIGINT NOT NULL,
  source_segment_id BIGINT NULL,
  source_name VARCHAR(255) NOT NULL,
  target_name VARCHAR(255) NOT NULL,
  relation_type VARCHAR(32) NOT NULL,
  confidence DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
  evidence_text TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  final_relation_id BIGINT NULL,
  reviewed_by BIGINT NULL,
  reviewed_at DATETIME NULL,
  edited_payload JSON NULL,
  review_note TEXT NULL,
  auto_created_nodes JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_candidate_relations_task_id (task_id),
  INDEX idx_candidate_relations_course_id (course_id),
  INDEX idx_candidate_relations_status (status),
  INDEX idx_candidate_relations_source_target (source_name, target_name),
  FOREIGN KEY (task_id) REFERENCES extraction_tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (resource_id) REFERENCES course_resources(id) ON DELETE CASCADE,
  FOREIGN KEY (source_segment_id) REFERENCES resource_segments(id) ON DELETE SET NULL,
  FOREIGN KEY (final_relation_id) REFERENCES knowledge_relations(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);
```

## Review 入库规则
- `accepted`：用候选原始字段创建或复用正式数据。
- `edited`：用 `edited_payload` 创建或复用正式数据，同时保留原始候选。
- `rejected`：不得写正式表。
- 候选关系确认时，如果 source/target 正式节点不存在，允许创建最小节点，并返回 `auto_created_nodes`。
