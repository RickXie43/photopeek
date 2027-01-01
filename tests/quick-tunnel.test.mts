import { test } from 'node:test'
import assert from 'node:assert/strict'
import { launchTunnel } from '../src/main/services/quick-tunnel.ts'

const ok = () => Response.json({ success: true, result: { hostname: 'test.trycloudflare.com' } })
const unexpected = () => assert.fail('must not advertise a URL before registration')

test('provisions through the supplied network stack and reports 429 without launching', async () => {
  await assert.rejects(
    launchTunnel(
      'missing',
      8080,
      async (url, init) => {
        assert.equal(url, 'https://api.trycloudflare.com/tunnel')
        assert.equal(init.method, 'POST')
        assert.equal(init.credentials, 'omit')
        return new Response(null, { status: 429 })
      },
      new AbortController().signal,
      unexpected
    ),
    /429/
  )
})

test('rejects unexpected public hostnames', async () => {
  await assert.rejects(
    launchTunnel(
      'missing',
      8080,
      async () =>
        Response.json({ success: true, result: { hostname: 'test.trycloudflare.com.invalid' } }),
      new AbortController().signal,
      unexpected
    ),
    /有效/
  )
})

test('cancelling during provisioning prevents a late launch', async () => {
  const controller = new AbortController()
  await assert.rejects(
    launchTunnel(
      'missing',
      8080,
      async () => {
        controller.abort()
        return ok()
      },
      controller.signal,
      unexpected
    ),
    { name: 'AbortError' }
  )
})

test('missing executable releases the one-shot listener and rejects', async () => {
  await assert.rejects(
    launchTunnel(
      'missing-cloudflared-test',
      8080,
      async () => ok(),
      new AbortController().signal,
      unexpected
    ),
    { code: 'ENOENT' }
  )
})
