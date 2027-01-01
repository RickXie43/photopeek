const fs = require('node:fs')
const sharp = require('sharp')
async function icons() {
  const base = await sharp('build/icon.svg').png().toBuffer()
  for (const f of ['build/icon.png', 'resources/icon.png']) fs.writeFileSync(f, base)
  const png = (n) => sharp(base).resize(n, n).png().toBuffer()
  const sizes = [16, 20, 24, 32, 40, 48, 64, 80, 96, 128, 256]
  const head = Buffer.alloc(6 + sizes.length * 16)
  head[2] = 1
  head[4] = sizes.length
  const parts = [head]
  let off = head.length
  for (const [i, n] of sizes.entries()) {
    const b = await png(n),
      j = 6 + i * 16
    head[j] = head[j + 1] = n
    head[j + 4] = 1
    head[j + 6] = 32
    head.writeUInt32LE(b.length, j + 8)
    head.writeUInt32LE(off, j + 12)
    off += b.length
    parts.push(b)
  }
  fs.writeFileSync('build/icon.ico', Buffer.concat(parts))
  const chunk = (key, b) => {
    const h = Buffer.alloc(8)
    h.write(key)
    h.writeUInt32BE(b.length + 8, 4)
    return Buffer.concat([h, b])
  }
  const mac = []
  for (const [key, n] of Object.entries({
    icp4: 16,
    icp5: 32,
    icp6: 64,
    ic07: 128,
    ic08: 256,
    ic09: 512,
    ic10: 1024,
    ic11: 32,
    ic12: 64,
    ic13: 256,
    ic14: 512
  }))
    mac.push(chunk(key, await png(n)))
  fs.writeFileSync('build/icon.icns', chunk('icns', Buffer.concat(mac)))
}
icons()
