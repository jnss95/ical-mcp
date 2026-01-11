#!/usr/bin/env node
/**
 * iCal MCP Server - Main entry point
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Calendar } from './calendar/index.js';
declare const calendars: Map<string, Calendar>;
/**
 * Create and configure the MCP server
 */
export declare function createServer(): McpServer;
export { calendars };
//# sourceMappingURL=index.d.ts.map