import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'

export interface DetectedInstall {
	gameDir: string
	docsPath: string
	source: 'cli' | 'env' | 'steam-macos' | 'steam-windows' | 'steam-linux' | 'epic-windows'
}

export interface DetectOptions {
	cliDocs?: string
	cliGameDir?: string
}

function docsPathFor(gameDir: string): string {
	return path.join(gameDir, 'CommunityResources', 'Docs', 'Docs.json')
}

function candidatePaths(): { gameDir: string; source: DetectedInstall['source'] }[] {
	const home = os.homedir()
	switch (process.platform) {
		case 'darwin':
			return [{ gameDir: path.join(home, 'Library/Application Support/Steam/steamapps/common/Satisfactory'), source: 'steam-macos' }]
		case 'win32': {
			const paths: { gameDir: string; source: DetectedInstall['source'] }[] = []
			for (const drive of ['C:', 'D:', 'E:', 'F:']) {
				paths.push({ gameDir: path.join(drive, 'Program Files (x86)/Steam/steamapps/common/Satisfactory'), source: 'steam-windows' })
				paths.push({ gameDir: path.join(drive, 'SteamLibrary/steamapps/common/Satisfactory'), source: 'steam-windows' })
				paths.push({ gameDir: path.join(drive, 'Steam/steamapps/common/Satisfactory'), source: 'steam-windows' })
				paths.push({ gameDir: path.join(drive, 'Program Files/Epic Games/SatisfactoryEarlyAccess'), source: 'epic-windows' })
				paths.push({ gameDir: path.join(drive, 'Program Files/Epic Games/SatisfactoryExperimental'), source: 'epic-windows' })
				paths.push({ gameDir: path.join(drive, 'Epic Games/SatisfactoryEarlyAccess'), source: 'epic-windows' })
			}
			return paths
		}
		case 'linux':
			return [
				{ gameDir: path.join(home, '.steam/steam/steamapps/common/Satisfactory'), source: 'steam-linux' },
				{ gameDir: path.join(home, '.local/share/Steam/steamapps/common/Satisfactory'), source: 'steam-linux' },
			]
		default:
			return []
	}
}

export function detectInstall(opts: DetectOptions = {}): DetectedInstall {
	if (opts.cliDocs) {
		if (!fs.existsSync(opts.cliDocs)) {
			throw new Error(`--docs path does not exist: ${opts.cliDocs}`)
		}
		return { gameDir: path.dirname(path.dirname(path.dirname(opts.cliDocs))), docsPath: opts.cliDocs, source: 'cli' }
	}
	if (opts.cliGameDir) {
		const docs = docsPathFor(opts.cliGameDir)
		if (!fs.existsSync(docs)) {
			throw new Error(`Docs.json not found under --game-dir: ${docs}`)
		}
		return { gameDir: opts.cliGameDir, docsPath: docs, source: 'cli' }
	}
	if (process.env.SATISFACTORY_DOCS) {
		const docs = process.env.SATISFACTORY_DOCS
		if (!fs.existsSync(docs)) {
			throw new Error(`SATISFACTORY_DOCS path does not exist: ${docs}`)
		}
		return { gameDir: path.dirname(path.dirname(path.dirname(docs))), docsPath: docs, source: 'env' }
	}
	if (process.env.SATISFACTORY_DIR) {
		const docs = docsPathFor(process.env.SATISFACTORY_DIR)
		if (!fs.existsSync(docs)) {
			throw new Error(`Docs.json not found under SATISFACTORY_DIR: ${docs}`)
		}
		return { gameDir: process.env.SATISFACTORY_DIR, docsPath: docs, source: 'env' }
	}
	const candidates = candidatePaths()
	for (const c of candidates) {
		const docs = docsPathFor(c.gameDir)
		if (fs.existsSync(docs)) {
			return { gameDir: c.gameDir, docsPath: docs, source: c.source }
		}
	}
	const tried = candidates.map(c => `  - ${docsPathFor(c.gameDir)}`).join('\n')
	throw new Error(
		`Could not locate a Satisfactory install. Tried:\n${tried}\n\n` +
			`Override one of:\n` +
			`  --docs <path/to/Docs.json>\n` +
			`  --game-dir <path/to/Satisfactory>\n` +
			`  SATISFACTORY_DOCS=<path/to/Docs.json>\n` +
			`  SATISFACTORY_DIR=<path/to/Satisfactory>`
	)
}
