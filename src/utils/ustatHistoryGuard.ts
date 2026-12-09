const BROKEN_SEGMENT = /^(?:undefined|null)$/i

/** 路径段本身是 undefined/null，或整段地址就是这两个字。 */
export function historyUrlIsBroken(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed || BROKEN_SEGMENT.test(trimmed)) return true
  let pathname = trimmed
  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) {
    try {
      pathname = new URL(trimmed, 'https://local.invalid').pathname
    } catch {
      return true
    }
  } else {
    pathname = trimmed.split(/[?#]/)[0]
  }
  return pathname.split('/').some((segment) => BROKEN_SEGMENT.test(segment))
}

/**
 * UStat 会包装 history.pushState/replaceState，并用第 3 参拼 URL。
 * 当第 3 参为 undefined/null 时，会被写成 "/undefined" 或 "/pindou/undefined"。
 * 在 UStat 脚本加载后包一层，把无效 URL 回退到当前地址。
 */
export function hardenHistoryUrlForUstat(): void {
  if (typeof window === 'undefined') return
  const flag = window as Window & { __ustatHistoryHardened?: boolean }
  if (flag.__ustatHistoryHardened) return
  flag.__ustatHistoryHardened = true

  const currentUrl = () => `${location.pathname}${location.search}${location.hash}`
  const sanitize = (url: string | URL | null | undefined) => {
    if (url == null || historyUrlIsBroken(String(url))) return currentUrl()
    return url
  }

  for (const method of ['pushState', 'replaceState'] as const) {
    const original = history[method].bind(history)
    history[method] = ((data: unknown, unused: string, url?: string | URL | null) =>
      original(data, unused, sanitize(url))) as History['pushState']
  }
}
