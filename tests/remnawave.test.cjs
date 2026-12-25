const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const { addBrig } = require('../remnawave/add-brig.cjs')

const icons = ['DownloadIcon', 'ExternalLink', 'CloudDownload', 'Plus', 'Check']
const config = {
  version: '1',
  platforms: { android: { apps: [{ name: 'First' }], enabled: true }, ios: { apps: [] } },
  svgLibrary: Object.fromEntries(icons.map(key => [key, '<svg/>'])),
  other: { keep: true }
}

test('append only the Android entry and the Brig icon', () => {
  const before = structuredClone(config)
  const out = addBrig(config)
  assert.deepEqual(config, before)
  const entry = out.platforms.android.apps.pop()
  assert.equal(entry.name, 'Brig')
  assert.equal(entry.featured, false)
  assert.equal(entry.svgIconKey, 'Brig')
  assert.match(out.svgLibrary.Brig, /^<svg /)
  delete out.svgLibrary.Brig
  assert.deepEqual(out, before)
  for (const block of entry.blocks) {
    for (const locale of ['en', 'ru', 'fa', 'zh', 'fr']) {
      assert.ok(block.title[locale]?.trim() && block.description[locale]?.trim())
      for (const button of block.buttons) assert.ok(button.text[locale]?.trim())
    }
  }
  const buttons = entry.blocks.flatMap(block => block.buttons)
  const store = new URL(buttons.find(button => button.type === 'external').link)
  assert.equal(store.origin, 'https://play.google.com')
  assert.equal(store.searchParams.get('id'), 'io.brig.client')
  const link = buttons.find(button => button.type === 'subscriptionLink').link
  assert.equal(link, 'brig://import/{{SUBSCRIPTION_LINK}}')
  const url = 'https://sub.example.invalid/sub/demo?a=b+c&label=a%2Fb'
  assert.equal(link.replace('{{SUBSCRIPTION_LINK}}', url), 'brig://import/' + url)
})

test('reject duplicates, version mismatches, missing icons and icon conflicts', () => {
  assert.throws(() => addBrig(addBrig(config)), /already appears/)
  assert.throws(() => addBrig({ ...config, version: '2' }), /Remnawave v1/)
  assert.throws(() => addBrig({ ...config, svgLibrary: {} }), /Missing theme icon/)
  assert.throws(() => addBrig({ ...config, svgLibrary: { Brig: 'different' } }), /different image/)
})

test('CLI keeps the input intact, refuses overwrites and never prints input JSON', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brig-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const run = () => spawnSync(process.execPath, [
    require.resolve('../remnawave/add-brig.cjs'), 'test.json', 'out.json'
  ], { cwd: dir, encoding: 'utf8' })
  const src = path.join(dir, 'test.json')
  const dest = path.join(dir, 'out.json')
  fs.writeFileSync(src, JSON.stringify(config))
  assert.equal(run().status, 0)
  assert.equal(fs.readFileSync(src, 'utf8'), JSON.stringify(config))
  assert.deepEqual(JSON.parse(fs.readFileSync(dest, 'utf8')), addBrig(config))
  fs.writeFileSync(dest, 'keep')
  assert.match(run().stderr, /new output file/)
  assert.equal(fs.readFileSync(dest, 'utf8'), 'keep')
  fs.writeFileSync(src, 'private-unparseable-data')
  const bad = run()
  assert.notEqual(bad.status, 0)
  assert.doesNotMatch(bad.stdout + bad.stderr, /private-unparseable-data/)
})
