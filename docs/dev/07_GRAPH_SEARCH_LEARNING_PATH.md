# 图谱、检索与学习路径实现指南

## 目标
实现正式知识图谱展示、节点详情、搜索定位、LLM 意图检索和基于前置关系的学习路径。只读取正式表：`knowledge_nodes`、`knowledge_relations`。不得用候选表渲染正式图谱。

## Graph API
`GET /api/courses/{course_id}/graph` 返回：
```json
{
  "nodes":[{"id":"node-1","node_id":1,"label":"机器学习","type":"概念","chapter":"机器学习基础","description":"..."}],
  "edges":[{"id":"edge-1","relation_id":1,"source":"node-1","target":"node-2","label":"包含关系","relation_type":"包含关系"}]
}
```

G6 使用字符串 id，业务操作用 node_id/relation_id。必须限制 course_id。

## 图谱生成
查询课程节点和关系，建立 `node_id -> node-{id}` 映射，转换为 G6 nodes/edges。跳过异常关系。MVP 假设单课程节点 <=500。

## G6 组件
`KnowledgeGraph.vue` 只负责渲染和事件，不调 API。props：nodes、edges、selectedNodeId、highlightedNodeIds、highlightedRelationIds。emits：nodeClick(nodeId)、edgeClick(relationId)。

布局默认 force layout。MVP 不保存节点位置。

## 关系方向
- 包含关系：source 包含 target。
- 前置关系：source 是 target 的前置知识。
- 相关关系：source 与 target 相关。
- 应用关系：source 应用于 target。

边必须显示箭头。

## 节点详情
`GET /api/nodes/{node_id}` 返回基础信息 + prerequisites + successors + related + applications。

聚合规则：
- 前置知识：`前置关系` 且 target=当前节点，返回 source。
- 后续知识：`前置关系` 且 source=当前节点，返回 target。
- 相关知识：`相关关系` 且 source/target 任一端为当前节点，返回另一端。
- 应用关系：`应用关系` 且 source=当前节点，返回 target。
- 包含关系：source=当前节点为包含的知识点，target=当前节点为所属知识点。

## 学习路径
`GET /api/nodes/{node_id}/learning-path?max_depth=5`。
只基于 `前置关系`。从目标节点反向找前置节点，递归上游，visited 防循环，max_depth 防爆炸，最后追加目标节点。MVP 返回合并路径，不要求多条最优路径。

方向自测：`梯度下降 前置关系 神经网络`。神经网络详情前置知识包含梯度下降；梯度下降详情后续知识包含神经网络；学习路径包含梯度下降 -> 神经网络。

## 关键词搜索
`GET /api/courses/{course_id}/search?keyword=神经网络`。
搜索字段：name、description、chapter、keywords_text。必须限制 course_id。返回最多 20 条。

前端交互：输入防抖 300ms -> 调接口 -> 展示下拉 -> 点击结果 -> 图谱定位高亮 -> 打开 NodeDetailPanel。

## LLM 意图检索
`POST /api/courses/{course_id}/search/intent`。
LLM 输出 intent + keyword 后由后端查 SQLite。支持：
- keyword_search：普通搜索。
- prerequisite_search：查目标节点前置知识。
- successor_search：查学完某节点后续知识。
- related_search：查相关关系。
- application_search：查应用关系。

降级：LLM 不可用或输出非法时，用原 query 做关键词检索。禁止生成 Chatbot 答案。

## 高亮
搜索定位：highlightedNodeIds=[node_id]。
学习路径：highlightedNodeIds=path.map(id)。MVP 可只高亮节点，不强制高亮边。

## GraphPage 数据流
页面加载课程详情和图谱。点击节点 -> 请求节点详情 + 学习路径 -> 打开详情面板。编辑节点/关系后重新加载 graph。删除当前节点后关闭详情面板。

## 自测
课程隔离、Graph 返回 nodes/edges、G6 渲染、点击节点详情、前置/后续方向、学习路径防循环、搜索定位、LLM 意图降级、admin 编辑、user 不显示编辑入口。
