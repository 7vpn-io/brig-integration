const test = require('node:test')
const assert = require('node:assert/strict')
const { brigImportLink } = require('../examples/brig-link.js')

const origin = 'https://example.com'

test('standalone HTML works without scripts and matches the dynamic integration', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../examples/index.html'), 'utf8')
  const demo = 'https://sub.example.invalid'
  const url = demo + '/sub/demo?plan=a+b&label=one%2Ftwo'
  assert.equal(html.match(/href="([^"]+)"/)[1], brigImportLink(url, demo))
  assert.doesNotMatch(html, /<script|\ssrc=/i)
})

test('matches the published Brig example', () => {
  assert.equal(brigImportLink(origin + '/sub/demo', origin),
    'brig://import/https%3A%2F%2Fexample.com%2Fsub%2Fdemo')
})

test('a single decode preserves plus signs, escapes and repeated query parameters', () => {
  const url = origin + '/s/a%2Fb?key=A+B%2BC%3D&tag=%26&tag=%252F'
  const link = new URL(brigImportLink(url, origin))
  assert.equal(link.protocol, 'brig:')
  assert.equal(link.host, 'import')
  assert.equal(link.search + link.hash, '')
  assert.equal(decodeURIComponent(link.pathname.slice(1)), url)
})

test('pins the provider including its port', () => {
  const provider = origin + ':8443'
  const url = provider + '/s/demo'
  assert.ok(brigImportLink(url, provider).startsWith('brig://import/'))
  assert.throws(() => brigImportLink(url, origin), TypeError)
  assert.throws(() => brigImportLink(origin + '.other.example/s', origin), TypeError)
})

test('rejects unsupported URLs without leaking their contents in errors', () => {
  for (const value of [
    null, 5, '', 'https://', 'not-a-url', 'http://example.com/s', 'javascript:alert(1)',
    'brig://import/https%3A%2F%2Fexample.com%2Fs', 'https://user:pass@example.com/s',
    origin + '/fragment#other', origin + '/bad%GG', origin + '/a/../s',
    origin + '/a b', origin + '/a\nb', origin + '/a\\b', 'https://[bad]/sensitive',
  ]) {
    assert.throws(() => brigImportLink(value, origin), error =>
      error instanceof TypeError && !error.input && !error.message.includes('sensitive'))
  }
})

test('rejects local names and IP literals even if the configured origin matches', () => {
  for (const name of ['localhost', 'sub.local', 'sub.home', 'sub.internal', '127.0.0.1', '[::1]']) {
    const provider = 'https://' + name
    assert.throws(() => brigImportLink(provider + '/sub', provider), TypeError)
  }
})

test('honors the Android limit on the original URL', () => {
  const url = (origin + '/').padEnd(8192, 'a')
  assert.ok(brigImportLink(url, origin))
  assert.throws(() => brigImportLink(url + 'a', origin), TypeError)
})
