import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeRelease, latestRelease, releases } from '../src/main/services/release.ts'

const url = releases + '/download/v2.0.10/photopeek-2.0.10-win-x64.zip'
const asset = {
  name: 'photopeek-2.0.10-win-x64.zip',
  browser_download_url: url,
  digest: 'sha256:' + 'a'.repeat(64)
}
const release = { tag_name: 'v2.0.10', assets: [asset] }

test('compares versions numerically and recognizes the matching Windows zip', () => {
  const next = describeRelease('2.0.9', release)
  assert.equal(next.status, 'available')
  assert.equal(next.zip?.url, url)
  assert.equal(next.currentVersion, 'v2.0.9')
  assert.equal(describeRelease('2.0.10', release).status, 'current')
  assert.equal(describeRelease('2.0.10', release).zip, undefined)
})

test('stale remote data never labels an older release current or offers downgrade', () => {
  const old = describeRelease('2.0.9', { tag_name: 'v2.0.0' })
  assert.equal(old.status, 'ahead')
  assert.equal(old.zip, undefined)
})

test('ignores invalid versions and non-stable releases', () => {
  for (const tag_name of ['', 'latest', 'v2.0.10-beta.1', 'v2.0.invalid']) {
    assert.throws(() => describeRelease('2.0.9', { tag_name }))
  }
  assert.throws(() => describeRelease('2.0.9', { ...release, draft: true }))
  assert.throws(() => describeRelease('2.0.9', { ...release, prerelease: true }))
})

test('does not install arbitrary assets or skip digest verification', () => {
  for (const patch of [
    { digest: '' },
    { name: 'mac.zip' },
    { browser_download_url: 'https://example.com/file.zip' }
  ]) {
    assert.equal(
      describeRelease('2.0.9', { ...release, assets: [{ ...asset, ...patch }] }).zip,
      undefined
    )
  }
})

test('uses GitHub API without a stale cached response', async () => {
  const result = await latestRelease('2.0.9', async (input, options) => {
    assert.equal(input, 'https://api.github.com/repos/RickXie43/photopeek/releases/latest')
    assert.equal(options?.cache, 'no-store')
    return Response.json(release)
  })
  assert.equal(result.zip?.digest, asset.digest)
})

test('API limit falls back to the official release manifest without Response.url', async () => {
  const result = await latestRelease('2.0.9', async (input) => {
    if (input !== releases + '/latest/download/SHA256SUMS.txt')
      return new Response(null, { status: 403 })
    return new Response(
      'a'.repeat(64) +
        '  photopeek-2.0.10-win-x64.zip\r\n' +
        'b'.repeat(64) +
        '  photopeek-2.0.10.dmg\n'
    )
  })
  assert.equal(result.status, 'available')
  assert.equal(result.zip?.url, url)
  assert.equal(result.zip?.digest, asset.digest)
})

test('malformed or ambiguous release manifests fail closed', async () => {
  const line = 'a'.repeat(64) + '  photopeek-2.0.10-win-x64.zip\n'
  for (const body of ['invalid', line + line, line.replace('photopeek', 'other')]) {
    await assert.rejects(latestRelease('2.0.9', async () => new Response(body)))
  }
})

test('network failures do not indicate that the app is current', async () => {
  await assert.rejects(latestRelease('2.0.9', async () => new Response(null, { status: 503 })))
})
