export function openUrlInNewTab(url: string) {
  const opened = window.open(url, '_blank')
  if (!opened) {
    window.location.assign(url)
    return
  }

  opened.opener = null
}
