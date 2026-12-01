<script setup lang="ts">
import { watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { hardenHistoryUrlForUstat } from '@/utils/ustatHistoryGuard'

/** Hub 根站；下载页单独记到蛋蛋便签站点 */
const HUB_USTAT_SRC =
  'https://019fabb0-6891-7e89-9f51-89b2491f12a5.spst2.com/ustat.js'
const NOTE_USTAT_SRC =
  'https://019fabc0-013a-7ccb-8268-02d484882e94.spst2.com/ustat.js'

const envSrc = (import.meta.env.VITE_USTAT_SCRIPT_URL as string | undefined)?.trim()
const route = useRoute()

let scriptEl: HTMLScriptElement | null = null

function resolveScriptSrc(path: string): string | undefined {
  if (envSrc) return envSrc
  if (!import.meta.env.PROD) return undefined
  return path === '/toolbox' || path.startsWith('/toolbox/') ? NOTE_USTAT_SRC : HUB_USTAT_SRC
}

function attachScript(src: string) {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
  if (existing) {
    hardenHistoryUrlForUstat()
    scriptEl = existing
    return
  }

  scriptEl = document.createElement('script')
  scriptEl.async = true
  scriptEl.src = src
  scriptEl.addEventListener('load', () => hardenHistoryUrlForUstat(), { once: true })
  document.head.appendChild(scriptEl)
}

function ensureScript(src: string | undefined) {
  if (typeof document === 'undefined') return
  if (!src) {
    scriptEl?.remove()
    scriptEl = null
    return
  }
  if (scriptEl?.src === src) return
  scriptEl?.remove()
  attachScript(src)
}

watchEffect((onCleanup) => {
  ensureScript(resolveScriptSrc(route.path))
  onCleanup(() => {
    // 不移除已注入的统计脚本，避免路由切换时重复加载；仅清本地引用
    scriptEl = null
  })
})
</script>

<template>
  <span class="site-analytics" aria-hidden="true" />
</template>
