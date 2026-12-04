import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(
	{
		server: {
			host: "0.0.0.0",
			port: 4000,
			strictPort: true,
			allowedHosts: ["account.rumiserver.beta"],
			hmr: {
				protocol: "ws",
				host: "localhost",
				clientPort: 4000
			}
		},
		build: {
			rollupOptions: {
				input: {
					index: resolve(__dirname, 'index.html'),
					auth: resolve(__dirname, 'auth.html'),
					dashboard: resolve(__dirname, 'dashboard.html'),
					e2ee: resolve(__dirname, 'e2ee.html'),
					header_form: resolve(__dirname, 'header_form.html'),
					icon_form: resolve(__dirname, 'icon_form.html'),
					login: resolve(__dirname, 'login.html'),
					'smartphone/login': resolve(__dirname, 'smartphone/login.html'),
					'smartphone/dashboard': resolve(__dirname, 'smartphone/dashboard.html'),
					'smartphone/welcome': resolve(__dirname, 'smartphone/welcome.html'),
					'smartphone/prof_edit': resolve(__dirname, 'smartphone/prof_edit.html'),
					'smartphone/secure': resolve(__dirname, 'smartphone/secure.html'),
					'smartphone/e2ee': resolve(__dirname, 'smartphone/e2ee.html'),
					'smartphone/icon_form': resolve(__dirname, 'smartphone/icon_form.html'),
					'smartphone/header_form': resolve(__dirname, 'smartphone/header_form.html'),
					'smartphone/auth': resolve(__dirname, 'smartphone/auth.html'),
					'smartphone/secure_reset': resolve(__dirname, 'smartphone/secure_reset.html'),
					prof_edit: resolve(__dirname, 'prof_edit.html'),
					secure: resolve(__dirname, 'secure.html'),
					secure_reset: resolve(__dirname, 'secure_reset.html'),
					welcome: resolve(__dirname, 'welcome.html')
				}
			}
		}
	}
);
