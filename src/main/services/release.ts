export const repo = 'RickXie43/photopeek'
export const releases = `https://github.com/${repo}/releases`

interface Release {
  tag_name: string
  draft?: boolean
  prerelease?: boolean
  assets?: { name: string; browser_download_url: string; digest?: string }[]
}

function versionParts(version: string): number[] {
  if (!/^v?\d+\.\d+\.\d+$/.test(version)) throw new Error('无法识别正式版本号')
  return version.replace(/^v/, '').split('.').map(Number)
}

export function describeRelease(current: string, release: Release) {
  if (release.draft || release.prerelease) throw new Error('未找到正式发布版本')
  const local = versionParts(current)
  const remote = versionParts(release.tag_name)
  const difference = remote.map((n, i) => n - local[i]).find((n) => n !== 0) ?? 0
  const version = remote.join('.')
  const tag = `v${version}`
  const name = `photopeek-${version}-win-x64.zip`
  const url = `${releases}/download/${tag}/${name}`
  const asset = release.assets?.find(
    (file) => file.name === name && file.browser_download_url === url
  )
  const digest = asset?.digest
  const zip =
    difference > 0 && digest && /^sha256:[a-f0-9]{64}$/.test(digest)
      ? { url, digest, version }
      : undefined
  return {
    currentVersion: `v${local.join('.')}`,
    latestVersion: tag,
    status: difference > 0 ? 'available' : difference < 0 ? 'ahead' : 'current',
    zip
  }
}

export async function latestRelease(current: string, request: typeof fetch) {
  const options: RequestInit = {
    cache: 'no-store',
    credentials: 'omit',
    headers: { 'User-Agent': 'PhotoPeek' }
  }
  try {
    const response = await request(`https://api.github.com/repos/${repo}/releases/latest`, {
      ...options,
      signal: AbortSignal.timeout(12000)
    })
    if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`)
    return describeRelease(current, await response.json())
  } catch {
    // Electron net.fetch can return an empty Response.url after redirects.
    // The release workflow always publishes the exact Windows filename and SHA-256.
    const response = await request(`${releases}/latest/download/SHA256SUMS.txt`, {
      ...options,
      signal: AbortSignal.timeout(15000)
    })
    if (!response.ok) throw new Error('无法访问 GitHub 发布清单')
    const lines = (await response.text())
      .split(/\r?\n/)
      .filter((line) => line.endsWith('-win-x64.zip'))
    const match =
      lines.length === 1 &&
      lines[0].match(/^([0-9a-f]{64})  photopeek-(\d+\.\d+\.\d+)-win-x64\.zip$/)
    if (!match) throw new Error('无法识别 GitHub 发布清单')
    const [, hash, version] = match
    const name = `photopeek-${version}-win-x64.zip`
    return describeRelease(current, {
      tag_name: 'v' + version,
      assets: [
        {
          name,
          browser_download_url: `${releases}/download/v${version}/${name}`,
          digest: 'sha256:' + hash
        }
      ]
    })
  }
}
