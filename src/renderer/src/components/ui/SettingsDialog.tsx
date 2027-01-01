import React, { useState, useEffect } from 'react'
import { Dialog } from '../ui/Dialog'
import { Button } from '../ui/Button'
import { FolderOpen, Info, Trash2 } from 'lucide-react'
import { useUpdates } from '../../hooks/useUpdates'
import { confirm } from '../ui/ConfirmDialog'

interface SettingsData {
  libraryPath: string
  language: string
  autoCheckUpdates: boolean
  nickname: string
}

export function SettingsDialog({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}): React.JSX.Element {
  const [settings, setSettings] = useState<SettingsData>({
    libraryPath: '',
    language: 'zh-CN',
    autoCheckUpdates: true,
    nickname: ''
  })
  const updates = useUpdates()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      loadSettings()
    }
  }, [open])

  const loadSettings = async (): Promise<void> => {
    try {
      const config = (await window.electron.ipcRenderer.invoke('settings:get')) as SettingsData
      const libPath = (await window.electron.ipcRenderer.invoke(
        'settings:getLibraryPath'
      )) as string
      setSettings({
        ...config,
        libraryPath: libPath
      })
    } catch (err) {
      console.error('Failed to load settings:', err)
    }
  }

  const handleSave = async (): Promise<void> => {
    setSaving(true)
    setError('')
    try {
      if (!settings.libraryPath.trim()) throw new Error('请选择照片库目录')
      const previousPath = await window.electron.ipcRenderer.invoke('settings:getLibraryPath')
      const savedSettings = await window.electron.ipcRenderer.invoke('settings:update', {
        ...settings,
        nickname: settings.nickname.trim()
      })
      window.dispatchEvent(new CustomEvent('settings-changed', { detail: savedSettings }))
      onClose()
      // Remount the renderer to discard old selections, requests and image caches.
      // The main process and newly opened database remain running.
      if (previousPath !== settings.libraryPath) window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请检查目录权限')
      console.error('Failed to save settings:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleSelectLibraryFolder = async (): Promise<void> => {
    try {
      const folder = await window.electron.ipcRenderer.invoke('import:selectFolder')
      if (folder) {
        setSettings((s) => ({ ...s, libraryPath: (folder as string) || '' }))
      }
    } catch (err) {
      console.error('Failed to select folder:', err)
    }
  }

  if (!open && updates.notice) {
    return (
      <button
        className="fixed bottom-5 right-5 z-40 rounded-xl bg-blue-600 px-4 py-2 text-sm text-white shadow-lg"
        onClick={updates.showSettings}
      >
        {updates.notice} · 查看更新
      </button>
    )
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!saving) onClose()
      }}
      title="设置"
      className="max-w-lg"
    >
      <div className="space-y-4">
        {/* Library Path */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <FolderOpen size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">照片库位置</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={settings.libraryPath}
              onChange={(e) => setSettings((s) => ({ ...s, libraryPath: e.target.value }))}
              className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007AFF]"
            />
            <Button variant="default" size="sm" onClick={handleSelectLibraryFolder}>
              浏览...
            </Button>
          </div>
          <div className="text-xs text-gray-400 mt-1">
            保存后立即加载此目录中的照片库，无需重启；空目录将创建新库，原照片库保留。
          </div>
        </section>

        <div className="h-px bg-gray-200 dark:bg-gray-700" />

        {/* Nickname */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm">👤</span>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">昵称</span>
          </div>
          <input
            type="text"
            value={settings.nickname}
            onChange={(e) => setSettings((s) => ({ ...s, nickname: e.target.value }))}
            placeholder="你的昵称（用作默认标签名）"
            className="w-full px-3 py-1.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007AFF]"
          />
          <div className="text-xs text-gray-400 mt-1">在放大模式下按空格键使用此昵称作为标签</div>
        </section>

        <div className="h-px bg-gray-200 dark:bg-gray-700" />

        {/* Cache Management */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <Trash2 size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">缓存管理</span>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-400 mb-2">
                清除所有数据（包括数据库、缩略图、缓存和已导入的照片），应用将恢复初始状态。
              </p>
              <CacheClearAllButton />
            </div>
          </div>
        </section>

        <div className="h-px bg-gray-200 dark:bg-gray-700" />

        {/* About */}
        <section>
          <div className="flex items-center gap-2 mb-1">
            <Info size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">关于</span>
          </div>
          <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
            <div className="flex items-center justify-between">
              <span>PhotoPeek {updates.version && 'v' + updates.version}</span>
              <Button size="sm" disabled={updates.busy} onClick={() => updates.check()}>
                {updates.checking ? '检查中…' : '检查更新'}
              </Button>
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.autoCheckUpdates}
                onChange={(e) => setSettings((s) => ({ ...s, autoCheckUpdates: e.target.checked }))}
              />
              启动时自动检查更新
            </label>
            <div role="status" className={updates.error ? 'text-red-500' : ''}>
              {updates.error || updates.message}
            </div>
            {(updates.available || updates.error) && (
              <div className="flex gap-2">
                {updates.canInstall && (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={updates.busy}
                    onClick={updates.install}
                  >
                    {updates.installing ? '下载并校验中…' : '下载并重启'}
                  </Button>
                )}
                <Button size="sm" onClick={updates.openPage}>
                  GitHub 发布页
                </Button>
              </div>
            )}
          </div>
        </section>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="default" onClick={onClose} disabled={saving}>
            取消
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  )
}

function CacheClearAllButton(): React.JSX.Element {
  const [clearing, setClearing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleClear = async (): Promise<void> => {
    const confirmed = await confirm({
      title: '清除所有数据',
      message:
        '确定要清除所有数据和设置吗？\n\n这将删除：\n• 所有事件和照片数据\n• 所有缩略图和缓存\n• 已导入的照片文件\n• 所有设置\n\n清除后将重启软件，此操作不可撤销！',
      confirmText: '清除并重启',
      cancelText: '取消',
      variant: 'danger'
    })
    if (!confirmed) return

    setClearing(true)
    setStatus('idle')
    setMessage('')

    try {
      const result = (await window.electron.ipcRenderer.invoke('cache:clear')) as {
        success: boolean
        error?: string
      }

      if (result.success) {
        setStatus('success')
        setMessage('已清除所有数据，正在重启...')
        setTimeout(() => {
          window.electron.ipcRenderer.invoke('app:restart')
        }, 1000)
      } else {
        setStatus('error')
        setMessage(result.error || '清除失败，请重试')
      }
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : '清除缓存时发生错误')
      console.error('Cache clear error:', err)
    } finally {
      setClearing(false)
    }
  }

  return (
    <div>
      <Button
        variant="danger"
        size="sm"
        onClick={handleClear}
        disabled={clearing}
        className="flex items-center gap-1"
      >
        {clearing ? (
          <>
            <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            清除中...
          </>
        ) : (
          <>
            <Trash2 size={14} />
            清除所有数据和设置
          </>
        )}
      </Button>
      {status === 'success' && <div className="text-xs text-green-600 mt-1">{message}</div>}
      {status === 'error' && <div className="text-xs text-red-500 mt-1">{message}</div>}
    </div>
  )
}
