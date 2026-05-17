import * as fs from 'fs'
import * as path from 'path'

import { runParseDocs } from '../bin/parseDocs'
import { optimizeIcons } from '../icons/optimize'
import { detectInstall } from './detectInstall'
import { resolveIcons } from './iconResolver'

interface CliArgs {
	docs?: string
	gameDir?: string
	refreshIcons: boolean
	skipIcons: boolean
}

function parseArgs(argv: string[]): CliArgs {
	const out: CliArgs = { refreshIcons: false, skipIcons: false }
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i]
		if (a === '--docs') out.docs = argv[++i]
		else if (a === '--game-dir') out.gameDir = argv[++i]
		else if (a === '--refresh-icons') out.refreshIcons = true
		else if (a === '--skip-icons') out.skipIcons = true
		else if (a === '-h' || a === '--help') {
			console.log(`Usage: yarn data:refresh [options]

Pulls the latest Docs.json from a local Satisfactory install,
regenerates src/data/output.json + imageMapping.json, then resolves
new icons from greeny/SatisfactoryTools and emits AVIF/WebP/PNG
triples in public/images/.

Options:
  --docs <path>       Use this Docs.json directly
  --game-dir <path>   Use this Satisfactory install directory
  --refresh-icons     Re-pull every icon from greeny (default: only missing)
  --skip-icons        Skip icon resolution and optimization entirely
  -h, --help          Show this help

Environment:
  SATISFACTORY_DOCS   Path to Docs.json
  SATISFACTORY_DIR    Path to Satisfactory install directory`)
			process.exit(0)
		}
	}
	return out
}

async function main() {
	const args = parseArgs(process.argv.slice(2))
	const repoRoot = path.resolve(__dirname, '..', '..', '..')
	const dataDir = path.join(repoRoot, 'src', 'data')
	const publicImagesDir = path.join(repoRoot, 'public', 'images')

	console.log('🛰  Detecting Satisfactory install...')
	const install = detectInstall({ cliDocs: args.docs, cliGameDir: args.gameDir })
	console.log(`   found: ${install.docsPath} (${install.source})`)

	console.log('📄 Copying Docs.json → src/data/en-US.json')
	fs.copyFileSync(install.docsPath, path.join(dataDir, 'en-US.json'))

	console.log('🛠  Running parseDocs...')
	const result = runParseDocs({ outputDir: dataDir })
	console.log(`   items: ${result.itemCount}, recipes: ${result.recipeCount}, buildings: ${result.buildingCount}`)
	console.log(`   generators: ${result.generatorCount}, miners: ${result.minerCount}, resources: ${result.resourceCount}, schematics: ${result.schematicCount}`)

	if (args.skipIcons) {
		console.log('🖼  --skip-icons set, done.')
		return
	}

	console.log('🖼  Resolving icons against greeny/SatisfactoryTools...')
	const imageMappingRaw = fs.readFileSync(path.join(dataDir, 'imageMapping.json'), 'utf8')
	const imageMapping = JSON.parse(imageMappingRaw) as { [k: string]: { full: string; short: string } }
	const iconResult = await resolveIcons({
		publicImagesDir,
		imageMapping,
		refreshAll: args.refreshIcons,
	})
	console.log(`   added: ${iconResult.added.length}, kept: ${iconResult.skipped.length}, missing: ${iconResult.missing.length}`)

	console.log('🗜  Optimizing icons (sharp → AVIF + WebP)...')
	const allPngs = fs
		.readdirSync(publicImagesDir)
		.filter(f => f.toLowerCase().endsWith('.png'))
	const opt = await optimizeIcons({ publicImagesDir, files: allPngs })
	console.log(`   processed: ${opt.processed}, skipped: ${opt.skipped}, errors: ${opt.errors.length}`)
	for (const e of opt.errors.slice(0, 10)) {
		console.warn(`   ! ${e.file}: ${e.message}`)
	}

	if (iconResult.missing.length > 0) {
		console.log(`\n⚠️  ${iconResult.missing.length} icons missing from greeny. Drop PNGs manually into public/images/ to fill:`)
		for (const m of iconResult.missing.slice(0, 50)) {
			console.log(`   - ${m}`)
		}
		if (iconResult.missing.length > 50) {
			console.log(`   ... and ${iconResult.missing.length - 50} more`)
		}
	}

	console.log('\n✅ Refresh complete. Review src/data/diff.txt for the data delta.')
}

main().catch(err => {
	console.error('\n❌ Refresh failed:')
	console.error(err instanceof Error ? err.message : err)
	process.exit(1)
})
