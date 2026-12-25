// Pin the origin in provider configuration. Never derive it from a visitor's input.
function brigImportLink(subscriptionUrl, providerOrigin) {
  // Keep the subscription secret out of exceptions, including URL parser errors.
  const invalid = () => new TypeError('Expected a direct HTTPS subscription URL for this provider')
  if (typeof subscriptionUrl !== 'string' || subscriptionUrl.length > 8192 ||
      /[\s\\#\x00-\x1f\x7f]|%(?![0-9a-f]{2})/i.test(subscriptionUrl)) {
    throw invalid()
  }

  let url
  try {
    url = new URL(subscriptionUrl)
  } catch {
    throw invalid()
  }

  // Use canonical URLs so parsing cannot silently change signed paths or query parameters.
  if (url.protocol !== 'https:' || url.origin !== providerOrigin ||
      url.username || url.password || url.href !== subscriptionUrl) {
    throw invalid()
  }

  // This sample accepts DNS names only. Brig checks the resolved addresses at import.
  const host = url.hostname
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
  if (host.length > 253 || !host.split('.').every(part => label.test(part)) ||
      !/\.[a-z][a-z0-9-]*$/.test(host) || /\.(local|localhost|localdomain|internal|home|arpa)$/.test(host)) {
    throw invalid()
  }

  const link = 'brig://import/' + encodeURIComponent(subscriptionUrl)
  if (link.length > 24576) throw invalid()
  return link
}

if (typeof module !== 'undefined') module.exports = { brigImportLink }
