import { useEffect, useState, useCallback, useRef } from 'react'
import { confirm } from '../components/ui/ConfirmDialog'
import { useUIStore } from '../stores/uiStore'

interface ReleaseInfo {
  status: 'current' | 'available' | 'ahead'
  latestVersion: string
  currentVersion: string
  canInstall: boolean
}

interface UpdateResponses {
  'updates:current': string
  'updates:checkLatest': ReleaseInfo | { error: string }
  'settings:get': { autoCheckUpdates: boolean }
  'updates:downloadAndInstall': { success?: boolean; error?: string }
  'updates:openDownloadPage': void
}

const invoke = <K extends keyof UpdateResponses>(channel: K, ...args: unknown[]) =>
  window.electron.ipcRenderer.invoke(channel, ...args) as Promise<UpdateResponses[K]>

export function useUpdates() {
  const { settingsDialogOpen, setSettingsDialogOpen } = useUIStore()
  const [version, setVersion] = useState('')
  const [checking, setChecking] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [info, setInfo] = useState<ReleaseInfo>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [finished, setFinished] = useState(false)

  const checked = useRef(false)
  const check = useCallback(async (automatic = false) => {
    if (automatic && checked.current) return
    checked.current = true
    setChecking(true)
    setError('')
    setInfo(undefined)
    setNotice('')
    try {
      const result = await invoke('updates:checkLatest')
      if ('error' in result) throw new Error(result.error)
      setInfo(result)
      if (automatic && result.status === 'available')
        setNotice('发现新版本 ' + result.latestVersion)
    } catch (err) {
      setError(err instanceof Error ? err.message : '检查失败，请稍后重试。')
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    invoke('updates:current')
      .then(setVersion)
      .catch(() => setError('无法读取本机版本'))
    const timer = setTimeout(async () => {
      const config = await invoke('settings:get').catch(() => null)
      if (config?.autoCheckUpdates) void check(true)
    }, 2500)
    return () => clearTimeout(timer)
  }, [check])

  useEffect(() => {
    if (!notice) return
    if (settingsDialogOpen) setNotice('')
    const timer = setTimeout(() => setNotice(''), 15000)
    return () => clearTimeout(timer)
  }, [notice, settingsDialogOpen])

  async function install(): Promise<void> {
    if (!info?.canInstall || installing) return
    if (
      !(await confirm({
        title: '更新 PhotoPeek',
        message: `下载 ${info.latestVersion} 并在校验后自动重启。请先保存设置并完成照片操作。`,
        confirmText: '下载并重启'
      }))
    )
      return
    setError('')
    setInstalling(true)
    try {
      const result = await invoke('updates:downloadAndInstall', info.latestVersion)
      if (!result.success) throw new Error(result.error)
      setFinished(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新失败，请稍后重试。')
      setInstalling(false)
    }
  }

  const available = info?.status === 'available'
  let message = ''
  if (info?.status === 'current') message = '已是最新正式版'
  if (info?.status === 'ahead') message = `本机版本高于 GitHub 正式版 ${info.latestVersion}`
  if (available) message = '发现新版本 ' + info.latestVersion
  if (installing) message = finished ? '正在重启…' : '正在准备更新，请勿退出应用。'

  return {
    version,
    check,
    checking,
    installing,
    busy: checking || installing,
    install,
    notice,
    available,
    canInstall: info?.canInstall,
    error,
    message,
    showSettings: () => setSettingsDialogOpen(true),
    openPage: () => invoke('updates:openDownloadPage')
  }
}
