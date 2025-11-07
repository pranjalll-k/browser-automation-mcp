#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { BrowserSnapshotAgent } from './index.js';

/**
 * MCP-Compliant Server for bhindi.io Platform Integration
 * Implements proper MCP protocol responses
 */

class MCPCompliantServer {
  constructor() {
    this.app = express();
    this.agent = null;
    this.setupMiddleware();
    this.setupMCPRoutes();
  }

  setupMiddleware() {
    // Enhanced CORS for bhindi.io platform
    this.app.use(cors({
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true
    }));
    
    this.app.use(express.json({ limit: '10mb' }));
    
    // Add MCP-specific headers
    this.app.use((req, res, next) => {
      res.setHeader('X-MCP-Version', '2024-11-05');
      res.setHeader('X-MCP-Server', 'browser-automation-mcp');
      next();
    });
  }

  setupMCPRoutes() {
    // MCP Protocol: Initialize
    this.app.post('/mcp/initialize', (req, res) => {
      res.json({
        jsonrpc: '2.0',
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: {
            name: 'browser-automation-mcp',
            version: '1.0.0'
          },
          capabilities: {
            tools: {}
          }
        }
      });
    });

    // MCP Protocol: List Tools
    this.app.post('/mcp/tools/list', (req, res) => {
      res.json({
        jsonrpc: '2.0',
        result: {
          tools: [
            {
              name: 'capture_screenshot',
              description: 'Capture a screenshot of any website URL with optional stealth mode',
              inputSchema: {
                type: 'object',
                properties: {
                  url: {
                    type: 'string',
                    description: 'The URL to capture (required)'
                  },
                  device: {
                    type: 'string',
                    enum: ['desktop', 'tablet', 'mobile'],
                    description: 'Device viewport type',
                    default: 'desktop'
                  },
                  fullPage: {
                    type: 'boolean',
                    description: 'Capture full page or viewport only',
                    default: true
                  },
                  waitTime: {
                    type: 'number',
                    description: 'Wait time in milliseconds after page load',
                    default: 3000
                  },
                  stealth: {
                    type: 'boolean',
                    description: 'Enable stealth mode to bypass bot detection',
                    default: false
                  }
                },
                required: ['url']
              }
            },
            {
              name: 'capture_responsive_set',
              description: 'Capture screenshots across multiple device sizes (desktop, tablet, mobile)',
              inputSchema: {
                type: 'object',
                properties: {
                  url: {
                    type: 'string',
                    description: 'The URL to capture (required)'
                  },
                  devices: {
                    type: 'array',
                    items: {
                      type: 'string',
                      enum: ['desktop', 'tablet', 'mobile']
                    },
                    description: 'Array of device types to capture',
                    default: ['desktop', 'tablet', 'mobile']
                  },
                  fullPage: {
                    type: 'boolean',
                    description: 'Capture full page or viewport only',
                    default: true
                  },
                  waitTime: {
                    type: 'number',
                    description: 'Wait time in milliseconds after page load',
                    default: 3000
                  },
                  stealth: {
                    type: 'boolean',
                    description: 'Enable stealth mode to bypass bot detection',
                    default: false
                  }
                },
                required: ['url']
              }
            }
          ]
        }
      });
    });

    // MCP Protocol: Call Tool
    this.app.post('/mcp/tools/call', async (req, res) => {
      try {
        const { params } = req.body;
        const { name, arguments: args } = params;

        switch (name) {
          case 'capture_screenshot':
            const screenshotResult = await this.handleCaptureScreenshot(args);
            res.json({
              jsonrpc: '2.0',
              result: {
                content: [
                  {
                    type: 'text',
                    text: screenshotResult.message
                  },
                  {
                    type: 'image',
                    data: screenshotResult.filepath,
                    mimeType: 'image/png'
                  }
                ]
              }
            });
            break;

          case 'capture_responsive_set':
            const responsiveResult = await this.handleCaptureResponsiveSet(args);
            res.json({
              jsonrpc: '2.0',
              result: {
                content: [
                  {
                    type: 'text',
                    text: responsiveResult.message
                  }
                ].concat(
                  responsiveResult.filepaths.map(filepath => ({
                    type: 'image',
                    data: filepath,
                    mimeType: 'image/png'
                  }))
                )
              }
            });
            break;

          default:
            res.status(400).json({
              jsonrpc: '2.0',
              error: {
                code: -32601,
                message: `Method not found: ${name}`
              }
            });
        }
      } catch (error) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: `Internal error: ${error.message}`
          }
        });
      }
    });

    // Health check (non-MCP)
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: 'browser-automation-mcp-compliant',
        version: '1.0.0',
        mcpVersion: '2024-11-05',
        timestamp: new Date().toISOString()
      });
    });

    // Capabilities endpoint for bhindi.io discovery
    this.app.get('/capabilities', (req, res) => {
      res.json({
        mcp: {
          version: '2024-11-05',
          capabilities: {
            tools: {
              capture_screenshot: true,
              capture_responsive_set: true
            }
          }
        },
        tools: [
          'capture_screenshot',
          'capture_responsive_set'
        ]
      });
    });
  }

  getDeviceViewport(device) {
    const devices = {
      'desktop': { width: 1920, height: 1080, label: 'desktop' },
      'tablet': { width: 768, height: 1024, label: 'tablet' },
      'mobile': { width: 375, height: 667, label: 'mobile' },
    };
    return devices[device] || devices['desktop'];
  }

  async initializeAgent(config = {}) {
    if (!this.agent) {
      this.agent = new BrowserSnapshotAgent(config);
      await this.agent.initialize();
    }
  }

  async handleCaptureScreenshot(args) {
    const {
      url,
      device = 'desktop',
      fullPage = true,
      waitTime = 3000,
      stealth = false
    } = args;

    const config = {
      outputDir: './mcp-screenshots',
      fullPage,
      waitTime,
      format: 'png',
      stealth
    };

    await this.initializeAgent(config);
    
    const viewport = this.getDeviceViewport(device);
    const filepath = await this.agent.captureSnapshot(url, viewport, viewport.label);

    return {
      message: `Screenshot captured successfully for ${url} at ${viewport.width}x${viewport.height} with ${stealth ? 'stealth mode' : 'normal mode'}`,
      url,
      device,
      viewport: `${viewport.width}x${viewport.height}`,
      filepath,
      stealth,
      waitTime,
      timestamp: new Date().toISOString()
    };
  }

  async handleCaptureResponsiveSet(args) {
    const {
      url,
      devices = ['desktop', 'tablet', 'mobile'],
      fullPage = true,
      waitTime = 3000,
      stealth = false
    } = args;

    const config = {
      outputDir: './mcp-screenshots',
      fullPage,
      waitTime,
      format: 'png',
      stealth
    };

    await this.initializeAgent(config);

    const viewports = devices.map(device => this.getDeviceViewport(device));
    const results = await this.agent.captureMultiple([url], viewports);

    return {
      message: `Responsive set captured for ${url}: ${results.successful.length}/${viewports.length} successful`,
      url,
      devices,
      successful: results.successful.length,
      failed: results.failed.length,
      filepaths: results.successful.map(r => r.filepath),
      stealth,
      waitTime,
      timestamp: new Date().toISOString()
    };
  }

  start(port = 3001) {
    this.app.listen(port, () => {
      console.log(`🌐 MCP-Compliant Browser Automation Server running on port ${port}`);
      console.log(`🎯 Optimized for bhindi.io Platform Integration!`);
      console.log(`📋 MCP Initialize: POST http://localhost:${port}/mcp/initialize`);
      console.log(`🔧 MCP Tools List: POST http://localhost:${port}/mcp/tools/list`);
      console.log(`⚡ MCP Tool Call: POST http://localhost:${port}/mcp/tools/call`);
      console.log(`❤️  Health: http://localhost:${port}/health`);
      console.log(`🎯 Capabilities: http://localhost:${port}/capabilities`);
    });
  }
}

// Start the MCP-compliant server
const server = new MCPCompliantServer();
server.start(3001);