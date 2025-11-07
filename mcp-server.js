#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { BrowserSnapshotAgent } from './index.js';
import fs from 'fs/promises';
import path from 'path';

/**
 * MCP Server for Browser Automation - Bhindi Platform Demo
 * Provides tools for capturing browser snapshots via Model Context Protocol
 */

class BrowserAutomationMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'browser-automation-mcp',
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

  /**
   * Setup MCP request handlers
   */
  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'capture_screenshot',
          description: 'Capture a screenshot of any website URL. Perfect for visual testing, documentation, and monitoring. Returns the file path of the captured screenshot.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The website URL to capture (must be a valid HTTP/HTTPS URL)',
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
              device: {
                type: 'string',
                enum: ['desktop', 'tablet', 'mobile', 'custom'],
                description: 'Device type preset (desktop=1920x1080, tablet=768x1024, mobile=375x667)',
                default: 'desktop',
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load for dynamic content',
                default: 2000,
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for the screenshot',
                default: './snapshots',
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'capture_responsive_set',
          description: 'Capture screenshots across multiple device sizes for responsive design testing. Perfect for validating how your site looks on desktop, tablet, and mobile.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The website URL to capture across all device sizes',
              },
              devices: {
                type: 'array',
                description: 'Array of device types to capture',
                items: {
                  type: 'string',
                  enum: ['desktop-hd', 'desktop-4k', 'tablet-portrait', 'tablet-landscape', 'mobile-small', 'mobile-large'],
                },
                default: ['desktop-hd', 'tablet-portrait', 'mobile-large'],
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              waitTime: {
                type: 'number',
                description: 'Wait time in milliseconds after page load',
                default: 2000,
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for screenshots',
                default: './snapshots',
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'capture_comparison_set',
          description: 'Capture before/after screenshots for A/B testing or change tracking. Useful for visual regression testing.',
          inputSchema: {
            type: 'object',
            properties: {
              urls: {
                type: 'array',
                description: 'Array of URLs to compare (e.g., [production_url, staging_url])',
                items: {
                  type: 'string'
                },
                minItems: 2,
                maxItems: 4,
              },
              device: {
                type: 'string',
                enum: ['desktop', 'tablet', 'mobile'],
                description: 'Device type for comparison',
                default: 'desktop',
              },
              labels: {
                type: 'array',
                description: 'Labels for each URL (e.g., ["production", "staging"])',
                items: {
                  type: 'string'
                },
              },
              fullPage: {
                type: 'boolean',
                description: 'Capture full page or viewport only',
                default: true,
              },
              outputDir: {
                type: 'string',
                description: 'Output directory for comparison screenshots',
                default: './comparisons',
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
          case 'capture_screenshot':
            return await this.handleCaptureScreenshot(args);

          case 'capture_responsive_set':
            return await this.handleCaptureResponsiveSet(args);

          case 'capture_comparison_set':
            return await this.handleCaptureComparisonSet(args);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  /**
   * Get viewport configuration for device types
   */
  getDeviceViewport(device) {
    const devices = {
      'desktop': { width: 1920, height: 1080, label: 'desktop' },
      'desktop-hd': { width: 1920, height: 1080, label: 'desktop-hd' },
      'desktop-4k': { width: 2560, height: 1440, label: 'desktop-4k' },
      'tablet': { width: 768, height: 1024, label: 'tablet' },
      'tablet-portrait': { width: 768, height: 1024, label: 'tablet-portrait' },
      'tablet-landscape': { width: 1024, height: 768, label: 'tablet-landscape' },
      'mobile': { width: 375, height: 667, label: 'mobile' },
      'mobile-small': { width: 360, height: 640, label: 'mobile-small' },
      'mobile-large': { width: 414, height: 896, label: 'mobile-large' },
    };
    return devices[device] || devices['desktop'];
  }

  /**
   * Initialize browser agent
   */
  async initializeAgent(config = {}) {
    if (!this.agent) {
      this.agent = new BrowserSnapshotAgent(config);
      await this.agent.initialize();
    }
  }

  /**
   * Cleanup browser agent
   */
  async cleanupAgent() {
    if (this.agent) {
      await this.agent.close();
      this.agent = null;
    }
  }

  /**
   * Handle capture_screenshot tool
   */
  async handleCaptureScreenshot(args) {
    const {
      url,
      width,
      height,
      device = 'desktop',
      fullPage = true,
      waitTime = 2000,
      outputDir = './snapshots',
    } = args;

    const config = { outputDir, fullPage, waitTime, format: 'png' };
    await this.initializeAgent(config);

    try {
      // Use device preset or custom dimensions
      let viewport;
      if (device !== 'custom') {
        viewport = this.getDeviceViewport(device);
      } else {
        viewport = {
          width: width || 1920,
          height: height || 1080,
          label: `custom-${width || 1920}x${height || 1080}`
        };
      }

      const filepath = await this.agent.captureSnapshot(url, viewport, viewport.label);

      return {
        content: [
          {
            type: 'text',
            text: `🎯 **Screenshot Captured Successfully!**

📸 **Details:**
• URL: ${url}
• Device: ${device} (${viewport.width}x${viewport.height})
• Type: ${fullPage ? 'Full page' : 'Viewport only'}
• Wait time: ${waitTime}ms

💾 **File saved to:**
\`${filepath}\`

✨ Perfect for visual testing, documentation, and sharing!`,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture screenshot: ${error.message}`);
    }
  }

  /**
   * Handle capture_responsive_set tool
   */
  async handleCaptureResponsiveSet(args) {
    const {
      url,
      devices = ['desktop-hd', 'tablet-portrait', 'mobile-large'],
      fullPage = true,
      waitTime = 2000,
      outputDir = './snapshots',
    } = args;

    const config = { outputDir, fullPage, waitTime, format: 'png' };
    await this.initializeAgent(config);

    try {
      const viewports = devices.map(device => this.getDeviceViewport(device));
      const results = await this.agent.captureMultiple([url], viewports);

      const successPaths = results.successful.map((r) => r.filepath);
      const deviceList = devices.map(device => {
        const viewport = this.getDeviceViewport(device);
        return `• ${device}: ${viewport.width}x${viewport.height}`;
      }).join('\n');

      return {
        content: [
          {
            type: 'text',
            text: `🎨 **Responsive Screenshots Captured!**

📱 **Tested across ${devices.length} device sizes:**
${deviceList}

📊 **Results:**
• Successful: ${results.successful.length}
• Failed: ${results.failed.length}
• Wait time: ${waitTime}ms per page

💾 **Files saved to:** \`${outputDir}\`

📝 **File paths:**
${successPaths.map(p => `• ${p.split('/').pop()}`).join('\n')}

🎯 Perfect for responsive design validation!`,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture responsive set: ${error.message}`);
    }
  }

  /**
   * Handle capture_comparison_set tool
   */
  async handleCaptureComparisonSet(args) {
    const {
      urls,
      device = 'desktop',
      labels = [],
      fullPage = true,
      outputDir = './comparisons',
    } = args;

    const config = { outputDir, fullPage, waitTime: 2000, format: 'png' };
    await this.initializeAgent(config);

    try {
      const viewport = this.getDeviceViewport(device);
      const results = await this.agent.captureMultiple(urls, [viewport]);

      const successPaths = results.successful.map((r) => r.filepath);
      const urlList = urls.map((url, i) => {
        const label = labels[i] || `Version ${i + 1}`;
        return `• ${label}: ${url}`;
      }).join('\n');

      return {
        content: [
          {
            type: 'text',
            text: `🔍 **Comparison Screenshots Captured!**

📊 **Compared ${urls.length} versions:**
${urlList}

📱 **Device:** ${device} (${viewport.width}x${viewport.height})

📈 **Results:**
• Successful captures: ${results.successful.length}
• Failed captures: ${results.failed.length}

💾 **Files saved to:** \`${outputDir}\`

📝 **Screenshots:**
${successPaths.map(p => `• ${p.split('/').pop()}`).join('\n')}

🎯 Perfect for A/B testing and visual regression detection!`,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Failed to capture comparison set: ${error.message}`);
    }
  }

  /**
   * Start the MCP server
   */
  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('🚀 Browser Automation MCP Server running on stdio');
    console.error('🎯 Ready for Bhindi Platform integration!');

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
const server = new BrowserAutomationMCPServer();
server.start().catch(console.error);