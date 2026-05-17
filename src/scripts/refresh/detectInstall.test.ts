import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { detectInstall } from './detectInstall'

describe('detectInstall', () => {
	let tmpDir: string
	let docsPath: string

	beforeEach(() => {
		tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sat-detect-'))
		const docsDir = path.join(tmpDir, 'CommunityResources', 'Docs')
		fs.mkdirSync(docsDir, { recursive: true })
		docsPath = path.join(docsDir, 'Docs.json')
		fs.writeFileSync(docsPath, '[]')
	})

	afterEach(() => {
		fs.rmSync(tmpDir, { recursive: true, force: true })
		delete process.env.SATISFACTORY_DIR
		delete process.env.SATISFACTORY_DOCS
	})

	it('accepts --docs directly', () => {
		const r = detectInstall({ cliDocs: docsPath })
		expect(r.source).toBe('cli')
		expect(r.docsPath).toBe(docsPath)
	})

	it('accepts --game-dir and derives Docs.json', () => {
		const r = detectInstall({ cliGameDir: tmpDir })
		expect(r.source).toBe('cli')
		expect(r.gameDir).toBe(tmpDir)
		expect(r.docsPath).toBe(docsPath)
	})

	it('reads SATISFACTORY_DIR env var', () => {
		process.env.SATISFACTORY_DIR = tmpDir
		const r = detectInstall()
		expect(r.source).toBe('env')
		expect(r.docsPath).toBe(docsPath)
	})

	it('reads SATISFACTORY_DOCS env var', () => {
		process.env.SATISFACTORY_DOCS = docsPath
		const r = detectInstall()
		expect(r.source).toBe('env')
		expect(r.docsPath).toBe(docsPath)
	})

	it('throws with a helpful message when no install is found', () => {
		expect(() => detectInstall({ cliDocs: '/no/such/file.json' })).toThrow(/does not exist/)
	})

	it('throws if --game-dir is missing Docs.json', () => {
		const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'sat-empty-'))
		expect(() => detectInstall({ cliGameDir: empty })).toThrow(/not found under --game-dir/)
		fs.rmSync(empty, { recursive: true, force: true })
	})
})
