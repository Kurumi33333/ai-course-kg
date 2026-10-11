import type { DashboardReportSnapshot } from '../types'
import { extractionTaskReviewStatusLabel } from '../domain/extractionTaskModel'
import { PRODUCT_BRAND } from './brand'
import { formatDate as formatDisplayDate } from './dateFormat'
import dashboardReportStyles from './dashboard-report.css?inline'

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatDate(value?: string) {
  return formatDisplayDate(value, 'mediumDateTime') ?? '暂无记录'
}

const reportTokenFallbacks = {
  '--background': 'Canvas',
  '--foreground': 'CanvasText',
  '--card': 'Canvas',
  '--card-foreground': 'CanvasText',
  '--border': 'GrayText',
  '--primary': 'Highlight',
  '--primary-foreground': 'HighlightText',
  '--muted': 'Canvas',
  '--muted-foreground': 'GrayText',
  '--swiss-font-text': 'sans-serif',
  '--swiss-font-serif': 'serif',
  '--workspace-content-max': '100%',
  '--workspace-page-padding-x': '0',
  '--swiss-space-12': '0',
  '--workspace-panel-radius': '0',
  '--workspace-border-width': '0',
  '--swiss-space-6': '0',
  '--swiss-space-3': '0',
  '--swiss-space-2': '0',
  '--workspace-context-rail-min-width': '100%',
  '--workspace-control-radius': '0',
  '--type-page-title': 'larger',
  '--swiss-leading-relaxed': 'normal',
  '--type-section-title': 'medium',
  '--swiss-weight-semibold': 'bold',
  '--type-body': 'medium',
  '--type-heading': 'large',
  '--type-caption': 'small',
  '--type-body-sm': 'medium',
  '--swiss-weight-medium': 'normal',
} satisfies Record<string, string>

function reportThemeStyle() {
  const tokenSource = typeof document === 'undefined'
    ? null
    : document.querySelector('.app-shell') ?? document.documentElement
  const computedStyle = tokenSource ? getComputedStyle(tokenSource) : null
  const theme = Object.entries(reportTokenFallbacks)
    .map(([name, fallback]) => `    ${name}: ${computedStyle?.getPropertyValue(name).trim() || fallback};`)
    .join('\n')
  const colorScheme = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    ? 'dark'
    : 'light'

  return `:root {\n  color-scheme: ${colorScheme};\n${theme}\n}`
}

export function buildDashboardReportHtml(snapshot: DashboardReportSnapshot) {
  const { course, totals, nodes, tasks } = snapshot
  const nodeRows = nodes.length
    ? nodes.map((node) => `<tr><td>${escapeHtml(node.label)}</td><td>${escapeHtml(node.chapter || '未分章')}</td><td>${escapeHtml(node.type)}</td></tr>`).join('')
    : '<tr><td colspan="3">暂无正式知识点</td></tr>'
  const taskRows = tasks.length
    ? tasks.map((task) => `<tr><td>#${task.id}</td><td>${escapeHtml(task.mode)}</td><td>${extractionTaskReviewStatusLabel(task)}</td><td>${task.candidate_node_count} 个知识点 · ${task.candidate_relation_count} 个关系</td></tr>`).join('')
    : '<tr><td colspan="4">暂无抽取任务</td></tr>'

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(course.name)} · 知识图谱报告</title>
  <style>${dashboardReportStyles}\n${reportThemeStyle()}</style>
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
