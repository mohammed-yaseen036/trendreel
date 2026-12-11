import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { fetchHackerNewsTrends } from './src/trends.js'

function localApiPlugin(): Plugin {
  return {
    name: 'trendreel-local-api',
    configureServer(server) {
      server.middlewares.use('/api/health', (request, response) => {
        if (request.method !== 'GET') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.end(JSON.stringify({ aiConfigured: false, model: 'gemini-3.1-flash-lite' }))
      })
      server.middlewares.use('/api/trends', (request, response) => {
        if (request.method !== 'GET') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET')
          response.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }
        void fetchHackerNewsTrends().then(items => {
          response.statusCode = 200
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({ source: 'Hacker News', fetchedAt: new Date().toISOString(), items }))
        }).catch(() => {
          response.statusCode = 502
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({ error: 'Live trend signals are temporarily unavailable.' }))
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApiPlugin()],
})
