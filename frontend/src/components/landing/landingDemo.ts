/*
 * Landing 演示数据：一段《人工智能基础》讲义与从中抽出的候选。
 * 每条 evidence 都是 SOURCE_SEGMENT.text 的原文子串，与真实抽取规则一致
 * （evidence_text 必须来自原文），页面据此高亮出处。
 */

export type DemoNodeKey = 'ml' | 'sl' | 'rl' | 'loss' | 'gd' | 'nn' | 'rules'

export interface DemoCandidate {
  key: DemoNodeKey
  name: string
  type: '概念' | '算法' | '模型'
  confidence: number
  evidence: string
  /** 图谱画布内的位置，百分比。 */
  x: number
  y: number
}

export interface DemoRelation {
  source: DemoNodeKey
  target: DemoNodeKey
  type: '包含关系' | '前置关系' | '相关关系'
}

export const SOURCE_SEGMENT = {
  course: '人工智能基础',
  file: '第3章 机器学习基础.pdf',
  location: '第 12 页 · 片段 12 / 42',
  text: '机器学习是人工智能的重要分支，它让计算机从数据中学习规律，而不依赖逐条编写的规则。机器学习通常包括监督学习、无监督学习和强化学习。监督学习用带标注的样本训练模型，常借助损失函数衡量误差，并用梯度下降逐步调整参数。理解神经网络之前，需要先学习监督学习的基本思路。',
} as const

export const DEMO_CANDIDATES: readonly DemoCandidate[] = [
  { key: 'ml', name: '机器学习', type: '概念', confidence: 0.92, evidence: '机器学习是人工智能的重要分支', x: 46, y: 16 },
  { key: 'sl', name: '监督学习', type: '概念', confidence: 0.88, evidence: '机器学习通常包括监督学习、无监督学习和强化学习', x: 26, y: 48 },
  { key: 'rl', name: '强化学习', type: '概念', confidence: 0.86, evidence: '机器学习通常包括监督学习、无监督学习和强化学习', x: 72, y: 42 },
  { key: 'nn', name: '神经网络', type: '模型', confidence: 0.84, evidence: '理解神经网络之前，需要先学习监督学习的基本思路', x: 62, y: 82 },
  { key: 'loss', name: '损失函数', type: '概念', confidence: 0.81, evidence: '常借助损失函数衡量误差', x: 12, y: 84 },
  { key: 'gd', name: '梯度下降', type: '算法', confidence: 0.79, evidence: '并用梯度下降逐步调整参数', x: 36, y: 90 },
  { key: 'rules', name: '逐条编写的规则', type: '概念', confidence: 0.41, evidence: '而不依赖逐条编写的规则', x: 84, y: 14 },
]

export const DEMO_RELATIONS: readonly DemoRelation[] = [
  { source: 'ml', target: 'sl', type: '包含关系' },
  { source: 'ml', target: 'rl', type: '包含关系' },
  { source: 'sl', target: 'loss', type: '相关关系' },
  { source: 'sl', target: 'gd', type: '相关关系' },
  { source: 'sl', target: 'nn', type: '前置关系' },
]

export interface SourcePart {
  text: string
  marked: boolean
}

/** 把原文按 evidence 切开，命中的部分标记出来；未命中时整段返回。 */
export function splitByEvidence(text: string, evidence: string | null): SourcePart[] {
  const index = evidence ? text.indexOf(evidence) : -1
  if (!evidence || index < 0) return [{ text, marked: false }]
  return [
    { text: text.slice(0, index), marked: false },
    { text: evidence, marked: true },
    { text: text.slice(index + evidence.length), marked: false },
  ].filter(part => part.text.length > 0)
}

export function formatConfidence(value: number) {
  return value.toFixed(2)
}

export const LEARNING_PATH = [
  { name: '人工智能概述', place: '第 1 章', reason: '课程起点，没有前置要求。' },
  { name: '机器学习', place: '第 3 章', reason: '机器学习是人工智能的重要分支' },
  { name: '监督学习', place: '第 3 章', reason: '机器学习通常包括监督学习、无监督学习和强化学习' },
  { name: '损失函数与梯度下降', place: '第 4 章', reason: '常借助损失函数衡量误差，并用梯度下降逐步调整参数' },
  { name: '神经网络', place: '第 5 章', reason: '理解神经网络之前，需要先学习监督学习的基本思路' },
] as const
