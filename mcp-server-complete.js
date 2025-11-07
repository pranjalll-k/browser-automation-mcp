#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { BrowserSnapshotAgent, loadConfig } from './index.js';
import fs from 'fs/promises';
import path from 'path';

/**
 * Complete MCP Server for Browser Automation - All Features Included
 * Ready for Bhindi Platform Integration
 */

class CompleteBrowserAutomationMCP {
  constructor() {
    this.server = new Server(
      {
        name: 'browser-automation-mcp-complete',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.agent = null;
    this.setupHandlers();
  }

  setupHandlers() {
    // List all available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'capture_snapshot',
          description: 'Capture a screenshot of a URL at a specific viewport size. Returns the file path of the captured screenshot.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The URL to capture (must be a valid HTTP/HTTPS URL)',
              },
              width: {
                type: 'number',
                description: 'Viewport width in pixels',
                default: 1920,
              },
              height: {
                type: 'number',
                description: 'Viewport height in pixels',
                default: 1080,
              },
              label: {
                type: 'string',
                description: 'Optional label for the viewport (e.g., "mobile", "desktop")',
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for the screenshot',
                default: './snapshots',
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load',
                default: 3000,
              },
              format: {
                type: 'string',
                enum: ['png', 'jpeg'],
                description: 'Image format',
                default: 'png',
              },
              quality: {
                type: 'number',
                description: 'JPEG quality (1-100)',
                default: 90,
              },
              stealth: {
                type: 'boolean',
                description: 'Enable stealth mode to bypass bot detection',
                default: false,
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'capture_multiple_viewports',
          description: 'Capture screenshots of a URL across multiple viewport sizes. Returns an array of file paths for all captured screenshots.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The URL to capture',
              },
              viewports: {
                type: 'array',
                description: 'Array of viewport configurations',
                items: {
                  type: 'object',
                  properties: {
                    width: {
                      type: 'number',
                      description: 'Viewport width in pixels',
                    },
                    height: {
                      type: 'number',
                      description: 'Viewport height in pixels',
                    },
                    label: {
                      type: 'string',
                      description: 'Optional label for the viewport',
                    },
                  },
                  required: ['width', 'height'],
                },
                default: [
                  { width: 1920, height: 1080, label: 'desktop' },
                  { width: 768, height: 1024, label: 'tablet' },
                  { width: 375, height: 667, label: 'mobile' },
                ],
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for screenshots',
                default: './snapshots',
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load',
                default: 3000,
              },
              format: {
                type: 'string',
                enum: ['png', 'jpeg'],
                description: 'Image format',
                default: 'png',
              },
              quality: {
                type: 'number',
                description: 'JPEG quality (1-100)',
                default: 90,
              },
              stealth: {
                type: 'boolean',
                description: 'Enable stealth mode to bypass bot detection',
                default: false,
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'capture_responsive_set',
          description: 'Capture a complete responsive design test set with common device sizes (mobile, tablet, desktop). Returns paths for all captured screenshots.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The URL to capture',
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for screenshots',
                default: './snapshots',
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load',
                default: 3000,
              },
              format: {
                type: 'string',
                enum: ['png', 'jpeg'],
                description: 'Image format',
                default: 'png',
              },
              quality: {
                type: 'number',
                description: 'JPEG quality (1-100)',
                default: 90,
              },
              stealth: {
                type: 'boolean',
                description: 'Enable stealth mode to bypass bot detection',
                default: false,
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'capture_from_config',
          description: 'Capture snapshots using a configuration file. Useful for batch operations with predefined settings.',
          inputSchema: {
            type: 'object',
            properties: {
              configPath: {
                type: 'string',
                description: 'Path to the configuration JSON file',
                default: './config.json',
              },
            },
            required: ['configPath'],
          },
        },
        {
          name: 'capture_multiple_urls',
          description: 'Capture screenshots of multiple URLs at specified viewports. Perfect for batch processing.',
          inputSchema: {
            type: 'object',
            properties: {
              urls: {
                type: 'array',
                description: 'Array of URLs to capture',
                items: {
                  type: 'string'
                },
                minItems: 1,
              },
              viewports: {
                type: 'array',
                description: 'Array of viewport configurations',
                items: {
                  type: 'object',
                  properties: {
                    width: { type: 'number' },
                    height: { type: 'number' },
                    label: { type: 'string' },
                  },
                  required: ['width', 'height'],
                },
                default: [
                  { width: 1920, height: 1080, label: 'desktop' },
                  { width: 768, height: 1024, label: 'tablet' },
                  { width: 375, height: 667, label: 'mobile' },
                ],
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for screenshots',
                default: './snapshots',
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load',
                default: 3000,
              },
              format: {
                type: 'string',
                enum: ['png', 'jpeg'],
                description: 'Image format',
                default: 'png',
              },
              quality: {
                type: 'number',
                description: 'JPEG quality (1-100)',
                default: 90,
              },
              stealth: {
                type: 'boolean',
                description: 'Enable stealth mode to bypass bot detection',
                default: false,
              },
            },
            required: ['urls'],
          },
        },
      ],
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        const { name, arguments: args } = request.params;

        switch (name) {
          case 'capture_snapshot':
            return await this.handleCaptureSnapshot(args);

          case 'capture_multiple_viewports':
            return await this.handleCaptureMultipleViewports(args);

          case 'capture_responsive_set':
            return await this.handleCaptureResponsiveSet(args);

          case 'capture_from_config':
            return await this.handleCaptureFromConfig(args);

          case 'capture_multiple_urls':
            return await this.handleCaptureMultipleUrls(args);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async initializeAgent(config = {}) {
    if (!this.agent) {
      this.agent = new BrowserSnapshotAgent(config);
      await this.agent.initialize();
    }
  }

  async cleanupAgent() {
    if (this.agent) {
      await this.agent.close();
      this.agent = null;
    }
  }

  async handleCaptureSnapshot(args) {
    const {
      url,
      width = 1920,
      height = 1080,
      label = '',
      outputDir = './snapshots',
      fullPage = true,
      waitTime = 3000,
      format = 'png',
      quality = 90,
    } = args;

    const config = { outputDir, fullPage, waitTime, format, quality };
    await this.initializeAgent(config);

    try {
      const viewport = { width, height, label };
      const filepath = await this.agent.captureSnapshot(url, viewport, label);

      return {
        content: [
          {
            type: 'text',
            text: `Successfully captured snapshot:\n\nURL: ${url}\nViewport: ${width}x${height}${label ? ` (${label})` : ''}\nFormat: ${format.toUpperCase()}\nFull page: ${fullPage}\nSaved to: ${filepath}`,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture snapshot: ${error.message}`);
    }
  }

  async handleCaptureMultipleViewports(args) {
    const {
      url,
      viewports = [
        { width: 1920, height: 1080, label: 'desktop' },
        { width: 768, height: 1024, label: 'tablet' },
        { width: 375, height: 667, label: 'mobile' },
      ],
      outputDir = './snapshots',
      fullPage = true,
      waitTime = 3000,
      format = 'png',
      quality = 90,
    } = args;

    const config = { outputDir, fullPage, waitTime, format, quality };
    await this.initializeAgent(config);

    try {
      const results = await this.agent.captureMultiple([url], viewports);

      const successPaths = results.successful.map((r) => r.filepath);
      const summary = `Captured ${results.successful.length} snapshots for ${url}\n\nViewports:\n${viewports
        .map((v) => `- ${v.width}x${v.height}${v.label ? ` (${v.label})` : ''}`)
        .join('\n')}\n\nFormat: ${format.toUpperCase()}\nQuality: ${quality}${format === 'jpeg' ? '%' : ''}\nFiles saved to: ${outputDir}\n\nPaths:\n${successPaths.join('\n')}`;

      if (results.failed.length > 0) {
        summary += `\n\nFailed captures: ${results.failed.length}`;
      }

      return {
        content: [
          {
            type: 'text',
            text: summary,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture multiple viewports: ${error.message}`);
    }
  }

  async handleCaptureResponsiveSet(args) {
    const { 
      url, 
      outputDir = './snapshots', 
      fullPage = true, 
      waitTime = 3000,
      format = 'png',
      quality = 90,
    } = args;

    const responsiveViewports = [
      { width: 1920, height: 1080, label: 'desktop-fullhd' },
      { width: 1366, height: 768, label: 'desktop-hd' },
      { width: 1024, height: 768, label: 'tablet-landscape' },
      { width: 768, height: 1024, label: 'tablet-portrait' },
      { width: 414, height: 896, label: 'mobile-large' },
      { width: 375, height: 667, label: 'mobile-medium' },
      { width: 360, height: 640, label: 'mobile-small' },
    ];

    const config = { outputDir, fullPage, waitTime, format, quality };
    await this.initializeAgent(config);

    try {
      const results = await this.agent.captureMultiple([url], responsiveViewports);

      const successPaths = results.successful.map((r) => r.filepath);
      const summary = `Captured complete responsive test set for ${url}\n\n${results.successful.length} snapshots across:\n- Desktop: 1920x1080, 1366x768\n- Tablet: 1024x768, 768x1024\n- Mobile: 414x896, 375x667, 360x640\n\nFormat: ${format.toUpperCase()}\nFiles saved to: ${outputDir}\n\nPaths:\n${successPaths.join('\n')}`;

      return {
        content: [
          {
            type: 'text',
            text: summary,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture responsive set: ${error.message}`);
    }
  }

  async handleCaptureFromConfig(args) {
    const { configPath = './config.json' } = args;

    try {
      const config = await loadConfig(configPath);
      await this.initializeAgent(config);

      const results = await this.agent.captureMultiple(config.urls, config.viewports);

      const summary = `Captured snapshots using config: ${configPath}\n\nURLs: ${config.urls.length}\nViewports: ${config.viewports.length}\nTotal snapshots: ${results.successful.length}\nFailed: ${results.failed.length}\nFormat: ${config.format || 'png'}\nQuality: ${config.quality || 90}\n\nFiles saved to: ${config.outputDir || './snapshots'}`;

      return {
        content: [
          {
            type: 'text',
            text: summary,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture from config: ${error.message}`);
    }
  }

  async handleCaptureMultipleUrls(args) {
    const {
      urls,
      viewports = [
        { width: 1920, height: 1080, label: 'desktop' },
        { width: 768, height: 1024, label: 'tablet' },
        { width: 375, height: 667, label: 'mobile' },
      ],
      outputDir = './snapshots',
      fullPage = true,
      waitTime = 3000,
      format = 'png',
      quality = 90,
    } = args;

    const config = { outputDir, fullPage, waitTime, format, quality };
    await this.initializeAgent(config);

    try {
      const results = await this.agent.captureMultiple(urls, viewports);

      const successPaths = results.successful.map((r) => r.filepath);
      const summary = `Batch capture completed!\n\nURLs: ${urls.length}\nViewports: ${viewports.length}\nTotal expected: ${urls.length * viewports.length}\nSuccessful: ${results.successful.length}\nFailed: ${results.failed.length}\n\nFormat: ${format.toUpperCase()}\nFiles saved to: ${outputDir}\n\nSample paths:\n${successPaths.slice(0, 5).join('\n')}${successPaths.length > 5 ? '\n... and more' : ''}`;

      return {
        content: [
          {
            type: 'text',
            text: summary,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture multiple URLs: ${error.message}`);
    }
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('🚀 Complete Browser Automation MCP Server running on stdio');
    console.error('✨ All features included - Ready for production!');

    // Cleanup on exit
    process.on('SIGINT', async () => {
      await this.cleanupAgent();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await this.cleanupAgent();
      process.exit(0);
    });
  }
}

// Start the server
const server = new CompleteBrowserAutomationMCP();
server.start().catch(console.error);