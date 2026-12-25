// Build a new Remnawave v1 file locally. Never log the contents of a provider's config.
const fs = require('node:fs')
const path = require('node:path')
const brig = require('./brig.android.json')
const svg = fs.readFileSync(path.join(__dirname, 'Brig.svg'), 'utf8').trim()

function addBrig(config) {
  const android = config?.platforms?.android
  const icons = config?.svgLibrary
  if (config?.version !== '1' || !Array.isArray(android?.apps) ||
      !icons || Array.isArray(icons) || typeof icons !== 'object') {
    throw new Error('Expected a Remnawave v1 file with platforms.android.apps and svgLibrary')
  }
  if (android.apps.some(app => app?.name?.trim().toLowerCase() === 'brig' ||
      app?.svgIconKey === 'Brig' || JSON.stringify(app).toLowerCase().includes('brig://import/'))) {
    throw new Error('Brig already appears in the Android list')
  }
  if (Object.hasOwn(icons, 'Brig') && icons.Brig !== svg) {
    throw new Error('The Brig icon key already contains a different image')
  }
  for (const block of brig.blocks) {
    for (const item of [block, ...block.buttons]) {
      if (!Object.hasOwn(icons, item.svgIconKey)) {
        throw new Error('Missing theme icon ' + item.svgIconKey)
      }
    }
  }
  return {
    ...config,
    platforms: {
      ...config.platforms,
      android: { ...android, apps: [...android.apps, brig] }
    },
    svgLibrary: { ...icons, Brig: svg }
  }
}

function main(args) {
  if (args.length !== 2) throw new Error('Usage: node remnawave/add-brig.cjs input.json output.json')
  const [source, target] = args
  let config
  try {
    config = JSON.parse(fs.readFileSync(source, 'utf8'))
  } catch {
    throw new Error('Cannot read the input as UTF-8 JSON')
  }
  const output = addBrig(config)
  try {
    fs.writeFileSync(target, JSON.stringify(output, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  } catch (err) {
    throw new Error(err.code === 'EEXIST' ? 'Choose a new output file' : 'Cannot write the output file')
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2))
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  }
}

module.exports = { addBrig }
