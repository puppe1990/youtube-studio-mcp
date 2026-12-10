#!/usr/bin/env node
/* Studio Set-Cookie overflows Node's 16 KiB default (UND_ERR_HEADERS_OVERFLOW). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { pathToFileURL } from 'node:url'

import { buildTools } from './tool-defs.js'

export { buildTools } from './tool-defs.js'

export const TOOLS = buildTools()

function asToolJson(payload) {
  return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] }
}

function asToolError(error) {
  return { content: [{ type: 'text', text: error.message }], isError: true }
}

function registerYtTool(server, tool) {
  server.tool(tool.name, tool.description, tool.schema, async (args) => {
    try {
      return asToolJson(await tool.run(args))
    } catch (error) {
      return asToolError(error)
    }
  })
}

/** Stdio MCP with yt_me, yt_videos, yt_video, yt_upload, yt_edit, yt_publish.
 * @example createServer({ fetchImpl, configPath, env: {} })
 */
export function createServer(deps = {}) {
  const server = new McpServer({ name: 'youtube-studio', version: '1.0.0' })
  for (const tool of buildTools(deps)) registerYtTool(server, tool)
  return server
}

async function main() {
  const server = createServer()
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error('youtube-studio MCP Server running on stdio')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(console.error)
}
