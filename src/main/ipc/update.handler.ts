import { app, ipcMain, net, shell } from 'electron'
import { createHash } from 'node:crypto'
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { promises as fs } from 'node:fs'
import * as path from 'node:path'
import { promisify } from 'node:util'
import { latestRelease, releases } from '../services/release'

const request: typeof fetch = (input, options) => net.fetch(input as string, options)
const check = () => latestRelease(app.getVersion(), request)
type Package = NonNullable<Awaited<ReturnType<typeof check>>['zip']>

function installed(): boolean {
  const root = process.env.LOCALAPPDATA
  return (
    !!root &&
    app.isPackaged &&
    process.platform === 'win32' &&
    process.arch === 'x64' &&
    path.relative(path.join(root, 'Programs', 'photopeek', 'photopeek.exe'), app.getPath('exe')) ===
      ''
  )
}

async function download(zip: Package, file: string): Promise<void> {
  const response = await net.fetch(zip.url, {
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(600000)
  })
  if (!response.ok || !response.body) throw new Error(`下载失败 (HTTP ${response.status})`)
  const hash = createHash('sha256')
  const output = await fs.open(file, 'wx')
  try {
    const reader = response.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      hash.update(value)
      await output.writeFile(value)
    }
  } finally {
    await output.close()
  }
  if ('sha256:' + hash.digest('hex') !== zip.digest) throw new Error('更新包校验失败，已取消安装')
}

async function prepareUpdate(zip: Package, ensureIdle: () => void): Promise<void> {
  const installDir = path.dirname(app.getPath('exe'))
  const work = await fs.mkdtemp(path.join(path.dirname(installDir), '.photopeek-update-'))
  const script = path.join(work, 'install.ps1')
  const powershell = path.join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe'
  )
  const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script]
  const options = { cwd: work, windowsHide: true }
  try {
    await download(zip, path.join(work, 'update.zip'))
    await fs.copyFile(
      path.join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'install-update.ps1'),
      script
    )
    await promisify(execFile)(powershell, [...args, '-Prepare', '-Version', zip.version], options)
    ensureIdle()
    const child = spawn(powershell, [...args, '-ParentId', String(process.pid)], {
      ...options,
      cwd: path.dirname(work),
      detached: true,
      stdio: 'ignore'
    })
    await once(child, 'spawn')
    child.unref()
  } catch (error) {
    await fs.rm(work, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}

export function registerUpdateHandlers(ensureIdle: () => void): void {
  let installing = false
  ipcMain.handle('updates:current', () => app.getVersion())
  ipcMain.handle('updates:checkLatest', async () => {
    try {
      const { zip, ...result } = await check()
      return { ...result, canInstall: installed() && !!zip }
    } catch {
      return { error: '无法确认最新版本，请检查网络或访问 GitHub 发布页。' }
    }
  })
  ipcMain.handle('updates:openDownloadPage', () => shell.openExternal(`${releases}/latest`))
  ipcMain.handle('updates:downloadAndInstall', async (_event, expected: string) => {
    if (!installed() || installing) return { error: '当前无法自动安装，请前往发布页。' }
    installing = true
    try {
      ensureIdle()
      // Never execute a download URL or checksum provided by the renderer.
      const release = await check()
      if (!release.zip || expected !== release.latestVersion) {
        throw new Error('发布信息已变更，请重新检查更新。')
      }
      await prepareUpdate(release.zip, ensureIdle)
      setImmediate(() => app.quit())
      return { success: true }
    } catch (error) {
      installing = false
      console.error('[Update]', error)
      return {
        error:
          error instanceof Error && !('code' in error)
            ? error.message
            : '更新失败，请稍后重试或前往发布页。'
      }
    }
  })
}
