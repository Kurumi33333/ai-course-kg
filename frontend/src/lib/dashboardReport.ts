import type { DashboardReportSnapshot } from '../types'
import { PRODUCT_BRAND } from './brand'

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatDate(value?: string) {
  if (!value) return '暂无记录'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '暂无记录'
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function taskStatus(task: DashboardReportSnapshot['tasks'][number]) {
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '抽取中'
  if (task.status === 'pending') return '排队中'
  if (task.status === 'failed') return '失败'
  return '已完成'
}

export function buildDashboardReportHtml(snapshot: DashboardReportSnapshot) {
  const { course, totals, nodes, tasks } = snapshot
  const fontFamily = typeof document === 'undefined'
    ? 'sans-serif'
    : getComputedStyle(document.documentElement).getPropertyValue('--swiss-font-text').trim() || 'sans-serif'
  const headingFontFamily = typeof document === 'undefined'
    ? 'serif'
    : getComputedStyle(document.documentElement).getPropertyValue('--swiss-font-serif').trim() || 'serif'
  const nodeRows = nodes.length
    ? nodes.map((node) => `<tr><td>${escapeHtml(node.label)}</td><td>${escapeHtml(node.chapter || '未分章')}</td><td>${escapeHtml(node.type)}</td></tr>`).join('')
    : '<tr><td colspan="3">暂无正式知识点</td></tr>'
  const taskRows = tasks.length
    ? tasks.map((task) => `<tr><td>#${task.id}</td><td>${escapeHtml(task.mode)}</td><td>${taskStatus(task)}</td><td>${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 个关系</td></tr>`).join('')
    : '<tr><td colspan="4">暂无抽取任务</td></tr>'

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(course.name)} · 知识图谱报告</title>
  <style>
    :root { color-scheme: light; font-family: ${fontFamily}; color: #191c1e; background: #f8f9fb; }
    body { max-width: 1080px; margin: 0 auto; padding: 48px 24px; background: #f8f9fb; }
    header, section { margin-bottom: 24px; border: 1px solid #e1e2e4; border-radius: 24px; background: #fff; padding: 24px; }
    header { color: #fff; background: linear-gradient(135deg, #003d9b, #0052cc); }
    h1, h2, p { margin: 0; }
    h1, h2, .meta strong { font-family: ${headingFontFamily}; }
    h1 { font-size: 32px; }
    h2 { margin-bottom: 16px; font-size: 20px; }
    p { margin-top: 8px; line-height: 1.6; opacity: .82; }
    .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 24px; }
    .meta div { border-radius: 12px; padding: 14px; background: rgb(255 255 255 / .14); }
    .meta strong, .meta span { display: block; }
    .meta strong { font-size: 24px; }
    .meta span { margin-top: 4px; font-size: 12px; opacity: .8; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { border-bottom: 1px solid #e1e2e4; padding: 12px 8px; text-align: left; }
    th { color: #737685; font-weight: 600; }
    @media (max-width: 640px) { body { padding: 20px 12px; } .meta { grid-template-columns: repeat(2, 1fr); } }
  </style>
</head>
<body>
  <header>
    <p>${escapeHtml(PRODUCT_BRAND.name)} · 建设报告</p>
    <h1>${escapeHtml(course.name)}</h1>
    <p>${escapeHtml(course.code || '课程空间')} · 导出时间 ${escapeHtml(formatDate(new Date().toISOString()))}</p>
    <div class="meta">
      <div><strong>${totals.nodes}</strong><span>知识点数量</span></div>
      <div><strong>${totals.relations}</strong><span>知识关系</span></div>
      <div><strong>${totals.resources}</strong><span>学习资源</span></div>
    </div>
  </header>
  <section>
    <h2>当前课程</h2>
    <p>${escapeHtml(course.description || '暂无课程描述')}</p>
    <p>最近更新：${escapeHtml(formatDate(course.updated_at))}</p>
  </section>
  <section>
    <h2>最近知识点</h2>
    <table><thead><tr><th>知识点</th><th>章节</th><th>类型</th></tr></thead><tbody>${nodeRows}</tbody></table>
  </section>
  <section>
    <h2>抽取任务</h2>
    <table><thead><tr><th>任务</th><th>模式</th><th>状态</th><th>候选项</th></tr></thead><tbody>${taskRows}</tbody></table>
  </section>
</body>
</html>`
}

export function exportDashboardReport(snapshot: DashboardReportSnapshot) {
  const html = buildDashboardReportHtml(snapshot)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const safeName = snapshot.course.name.replace(/[\\/:*?"<>|]/g, '-').trim() || '课程'
  link.href = url
  link.download = `${safeName}-知识图谱报告.html`
  link.setAttribute('aria-hidden', 'true')
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
