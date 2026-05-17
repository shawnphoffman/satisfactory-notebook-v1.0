import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 3210)

export default defineConfig({
	testDir: './tests',
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	workers: 1,
	reporter: 'list',
	use: {
		baseURL: `http://127.0.0.1:${PORT}`,
		trace: 'retain-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
	webServer: {
		command: `yarn build && yarn start -p ${PORT}`,
		url: `http://127.0.0.1:${PORT}/printables`,
		timeout: 180_000,
		reuseExistingServer: !process.env.CI,
	},
})
