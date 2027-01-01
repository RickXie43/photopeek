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
    // GitHub's HTML redirect still identifies the release during API rate limiting.
    // Without a verified asset digest only offer the official release page.
    const response = await request(`${releases}/latest`, {
      ...options,
      method: 'HEAD',
      signal: AbortSignal.timeout(10000)
    })
    const prefix = `${releases}/tag/`
    if (!response.ok || !response.url.startsWith(prefix)) throw new Error('无法访问 GitHub 发布页')
    return describeRelease(current, { tag_name: response.url.slice(prefix.length) })
  }
}
