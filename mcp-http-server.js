#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { BrowserSnapshotAgent } from './index.js';

/**
 * HTTP MCP Server for Bhindi Platform Integration
 * Provides REST API endpoints for browser automation
 */

class BrowserAutomationHTTPServer {
  constructor() {
    this.app = express();
    this.agent = null;
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    this.app.use(cors({
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning', 'X-Requested-With']
    }));
    this.app.use(express.json());
    
    // Add ngrok bypass headers for all responses
    this.app.use((req, res, next) => {
      res.setHeader('ngrok-skip-browser-warning', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'ngrok-skip-browser-warning, Content-Type, Authorization, X-Requested-With');
      next();
    });
  }

  setupRoutes() {
    // MCP Protocol: Initialize endpoint
    this.app.post('/mcp/initialize', (req, res) => {
      res.json({
        jsonrpc: '2.0',
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: {
            name: 'custom-browser-screenshot-mcp',
            version: '1.0.0'
          },
          capabilities: {
            tools: {}
          }
        },
        id: req.body.id || 1
      });
    });

    // MCP Protocol: Tools list endpoint
    this.app.post('/mcp/tools/list', (req, res) => {
      res.json({
        jsonrpc: '2.0',
        result: {
          tools: [
            {
              name: 'capture_snapshot',
              description: 'Capture a screenshot of any website URL',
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
            }
          ]
        },
        id: req.body.id || 1
      });
    });

    // MCP Protocol: Tool call endpoint
    this.app.post('/mcp/tools/call', async (req, res) => {
      try {
        const { params } = req.body;
        const { name, arguments: args } = params;

        if (name === 'capture_snapshot') {
          const result = await this.handleCaptureScreenshot(args);
          res.json({
            jsonrpc: '2.0',
            result: {
              content: [
                {
                  type: 'text',
                  text: result.message
                },
                {
                  type: 'text',
                  text: `Screenshot saved: ${result.filepath}`
                },
                {
                  type: 'text', 
                  text: `Viewport: ${result.viewport}, Device: ${result.device}, Timestamp: ${result.timestamp}`
                }
              ]
            },
            id: req.body.id || 1
          });
        } else {
          res.status(400).json({
            jsonrpc: '2.0',
            error: {
              code: -32601,
              message: `Method not found: ${name}`
            },
            id: req.body.id || 1
          });
        }
      } catch (error) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: `Internal error: ${error.message}`
          },
          id: req.body.id || 1
        });
      }
    });

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: 'custom-browser-screenshot-mcp',
        version: '1.0.0',
        timestamp: new Date().toISOString()
      });
    });

    // MCP tools list
    this.app.get('/mcp/tools', (req, res) => {
      res.json({
        tools: [
          {
            name: 'capture_snapshot',
            description: 'Capture a screenshot of any website URL',
            parameters: {
              url: 'string (required)',
              device: 'string (desktop|tablet|mobile)',
              fullPage: 'boolean',
              waitTime: 'number',
              stealth: 'boolean (enable bot detection bypass)'
            }
          },
          {
            name: 'capture_screenshot',
            description: 'Capture a screenshot of any website URL',
            parameters: {
              url: 'string (required)',
              device: 'string (desktop|tablet|mobile)',
              fullPage: 'boolean',
              waitTime: 'number',
              stealth: 'boolean (enable bot detection bypass)'
            }
          },
          {
            name: 'capture_responsive_set', 
            description: 'Capture across multiple device sizes',
            parameters: {
              url: 'string (required)',
              devices: 'array of device types',
              stealth: 'boolean (enable bot detection bypass)'
            }
          }
        ]
      });
    });

    // Screenshot capture endpoint (capture_snapshot - bhindi.io expected name)
    this.app.post('/mcp/capture_snapshot', async (req, res) => {
      try {
        let params;
        
        // Handle JSON-RPC 2.0 format (bhindi.io platform)
        if (req.body.jsonrpc && req.body.method && req.body.params) {
          params = req.body.params.arguments || req.body.params;
        } else {
          // Handle direct REST API format
          params = req.body;
        }
        
        const result = await this.handleCaptureScreenshot(params);
        
        // Return JSON-RPC 2.0 format if request was JSON-RPC
        if (req.body.jsonrpc) {
          res.json({
            jsonrpc: "2.0",
            result: {
              content: [
                {
                  type: "text",
                  text: result.message
                },
                {
                  type: "text", 
                  text: `Screenshot saved: ${result.filepath}`
                }
              ]
            },
            id: req.body.id
          });
        } else {
          // Return REST format
          res.json({
            success: true,
            data: result
          });
        }
      } catch (error) {
        if (req.body.jsonrpc) {
          res.status(500).json({
            jsonrpc: "2.0",
            error: {
              code: -32603,
              message: error.message
            },
            id: req.body.id
          });
        } else {
          res.status(500).json({
            success: false,
            error: error.message
          });
        }
      }
    });

    // Screenshot capture endpoint (alternative name)
    this.app.post('/mcp/capture_screenshot', async (req, res) => {
      try {
        const result = await this.handleCaptureScreenshot(req.body);
        res.json({
          success: true,
          data: result
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Responsive set endpoint
    this.app.post('/mcp/capture_responsive_set', async (req, res) => {
      try {
        const result = await this.handleCaptureResponsiveSet(req.body);
        res.json({
          success: true,
          data: result
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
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

  async handleCaptureScreenshot(params) {
    const {
      url,
      device = 'desktop',
      fullPage = true,
      waitTime = 2000,
      outputDir = './snapshots',
      stealth = false
    } = params;

    const config = { outputDir, fullPage, waitTime, format: 'png', stealth };
    await this.initializeAgent(config);

    const viewport = this.getDeviceViewport(device);
    const filepath = await this.agent.captureSnapshot(url, viewport, viewport.label);

    return {
      message: 'Screenshot captured successfully',
      url,
      device,
      viewport: `${viewport.width}x${viewport.height}`,
      filepath,
      timestamp: new Date().toISOString()
    };
  }

  async handleCaptureResponsiveSet(params) {
    const {
      url,
      devices = ['desktop', 'tablet', 'mobile'],
      fullPage = true,
      waitTime = 2000,
      outputDir = './snapshots',
      stealth = false
    } = params;

    const config = { outputDir, fullPage, waitTime, format: 'png', stealth };
    await this.initializeAgent(config);

    const viewports = devices.map(device => this.getDeviceViewport(device));
    const results = await this.agent.captureMultiple([url], viewports);

    return {
      message: 'Responsive screenshots captured',
      url,
      devices,
      successful: results.successful.length,
      failed: results.failed.length,
      filepaths: results.successful.map(r => r.filepath),
      timestamp: new Date().toISOString()
    };
  }

  start(port = 3000) {
    this.app.listen(port, () => {
      console.log(`🌐 Browser Automation HTTP Server running on port ${port}`);
      console.log(`🎯 Bhindi Platform Integration Ready!`);
      console.log(`📋 API Docs: http://localhost:${port}/mcp/tools`);
      console.log(`❤️  Health: http://localhost:${port}/health`);
    });
  }
}

// Start the HTTP server
const server = new BrowserAutomationHTTPServer();
server.start(3000);