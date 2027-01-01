import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'

type RequestTunnel = (url: string, options: RequestInit) => Promise<Response>

// cloudflared's quick-service client ignores the system proxy. Use Electron's
// network stack and hand the response to this child only, without disk or argv secrets.
export async function launchTunnel(
  binary: string,
  port: number,
  request: RequestTunnel,
  signal: AbortSignal,
  connected: (url: string) => void
): Promise<void> {
  const response = await request('https://api.trycloudflare.com/tunnel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    redirect: 'error',
    signal
  })
  if (response.status === 429) {
    throw new Error('Cloudflare 临时隧道申请过于频繁（429），请稍后再试或检查系统代理。')
  }
  if (!response.ok) throw new Error(`Cloudflare 申请失败（HTTP ${response.status}）`)
  const payload = await response.text()
  const result = JSON.parse(payload)
  const host = result.result?.hostname?.replace(/^https:\/\//, '')
  if (!result.success || !/^[a-z0-9-]+\.trycloudflare\.com$/.test(host)) {
    throw new Error('Cloudflare 未返回有效的共享地址')
  }
  signal.throwIfAborted()
  const key = randomUUID()
  let used = false
  const relay = createServer((req, res) => {
    if (used || req.method !== 'POST' || req.url !== `/${key}/tunnel`) {
      res.writeHead(404).end()
      return
    }
    used = true
    res.writeHead(200, { 'Content-Type': 'application/json', Connection: 'close' }).end(payload)
    relay.close()
  })
  try {
    relay.listen(0, '127.0.0.1')
    await once(relay, 'listening')
    signal.throwIfAborted()
    const address = relay.address()
    if (!address || typeof address === 'string') throw new Error('无法启动本地隧道')
    const child = spawn(
      binary,
      [
        'tunnel',
        '--no-autoupdate',
        '--url',
        `http://127.0.0.1:${port}`,
        '--quick-service',
        `http://127.0.0.1:${address.port}/${key}`,
        '--protocol',
        'http2'
      ],
      { windowsHide: true, signal, stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let logs = ''
    let ready = false
    function read(chunk: Buffer): void {
      logs = (logs + chunk.toString()).slice(-8192)
      if (!ready && !signal.aborted && logs.includes('Registered tunnel connection')) {
        ready = true
        connected(`https://${host}`)
      }
    }
    child.stdout.on('data', read)
    child.stderr.on('data', read)
    await once(child, 'close')
    if (/no such host|DNS resolution failed/i.test(logs)) throw new Error('Cloudflare DNS 解析失败')
    throw new Error(ready ? '公网连接已断开' : '无法连接 Cloudflare，请检查网络及 TCP 7844 端口')
  } finally {
    relay.close()
    relay.closeAllConnections()
  }
}
