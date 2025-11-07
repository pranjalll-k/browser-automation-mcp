# Browser Automation MCP

A powerful browser automation tool built with Puppeteer that captures snapshots of web pages with advanced features including stealth mode, device simulation, and comprehensive MCP (Model Context Protocol) support.

## Features

**Advanced Web Automation**
- High-quality screenshot capture with configurable formats (PNG, JPEG)
- Responsive device simulation (desktop, mobile, tablet)
- Full-page or viewport-only captures
- Stealth mode for bot detection bypass
- Configurable wait times for dynamic content loading

**MCP Integration**
- Full Model Context Protocol support with JSON-RPC 2.0
- HTTP endpoints for easy integration
- RESTful API with CORS support
- ngrok tunneling for public access
- Platform-ready for external MCP integrations

**Stealth & Security**
- Puppeteer-extra stealth plugin integration
- Bot detection bypass capabilities
- Headless browser automation
- Secure file handling and output management

## Installation

```bash
npm install
```

## Dependencies

- **puppeteer**: Browser automation
- **puppeteer-extra**: Enhanced Puppeteer functionality
- **puppeteer-extra-plugin-stealth**: Bot detection bypass
- **express**: HTTP server framework
- **cors**: Cross-Origin Resource Sharing
- **@modelcontextprotocol/sdk**: MCP protocol implementation
- **ngrok**: Public tunnel creation

## Usage

### Basic Snapshot Capture

```javascript
const BrowserSnapshotAgent = require('./index.js');

const agent = new BrowserSnapshotAgent({
    outputDir: './snapshots',
    waitTime: 3000,
    stealth: true,
    format: 'png'
});

await agent.captureSnapshot('https://example.com', {
    device: 'desktop',
    fullPage: true,
    stealth: true
});
```

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/pranjalll-k/browser-automation-mcp.git
cd browser-automation-mcp
npm install
```

### 2. Start the MCP Server

```bash
node mcp-http-server.js
```

The server will start on port 3000 and display:
```
MCP Browser Snapshot Server running on port 3000
```

### 3. Test the Server

Verify the server is working:
```bash
curl http://localhost:3000/health
```

You should see: `{"status":"healthy","timestamp":"..."}`

## Server Endpoints

The server runs on port 3000 and provides the following endpoints:

#### MCP Protocol Endpoints
- `POST /mcp/initialize` - Initialize MCP connection
- `POST /mcp/tools/list` - List available tools
- `POST /mcp/tools/call` - Execute tool calls

#### REST API Endpoints
- `POST /capture-screenshot` - Capture screenshots
- `POST /capture-snapshot` - Capture snapshots (alias)
- `GET /health` - Health check

### Example API Usage

```bash
# Capture a desktop screenshot
curl -X POST http://localhost:3000/capture-screenshot \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com",
    "device": "desktop",
    "fullPage": true,
    "stealth": true,
    "waitTime": 3000
  }'

# Capture a mobile screenshot
curl -X POST http://localhost:3000/capture-screenshot \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com",
    "device": "mobile",
    "stealth": true,
    "waitTime": 2000
  }'
```

## Device Configurations

The agent supports multiple device presets:

- **desktop**: 1920x1080 resolution
- **mobile**: 375x667 resolution (iPhone 8)
- **tablet**: 768x1024 resolution (iPad)
- **mobile_landscape**: 667x375 resolution
- **tablet_landscape**: 1024x768 resolution

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `outputDir` | string | `'./snapshots'` | Directory for saved screenshots |
| `waitTime` | number | `3000` | Wait time before capture (ms) |
| `fullPage` | boolean | `true` | Capture full page or viewport only |
| `format` | string | `'png'` | Image format (png/jpeg) |
| `quality` | number | `90` | JPEG quality (1-100) |
| `stealth` | boolean | `false` | Enable stealth mode |

## MCP Integration

This project implements the Model Context Protocol (MCP) for seamless integration with AI platforms. The MCP server provides:

### Available Tools

1. **capture_screenshot**
   - Description: Captures screenshots of web pages
   - Parameters: url, device, fullPage, waitTime, stealth, outputDir

2. **capture_snapshot** 
   - Description: Alias for capture_screenshot
   - Parameters: Same as capture_screenshot

### JSON-RPC 2.0 Support

The server fully implements the MCP specification with proper JSON-RPC 2.0 responses:

```json
{
  "jsonrpc": "2.0",
  "id": "request-id",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "Screenshot captured successfully"
      }
    ]
  }
}
```

## Public Access with ngrok

To make your local server accessible from external platforms:

### Install ngrok
```bash
# macOS with Homebrew
brew install ngrok

# Or download from https://ngrok.com/download
```

### Create Public Tunnel
1. Start the MCP server: `node mcp-http-server.js`
2. In another terminal: `ngrok http 3000`
3. Copy the HTTPS URL from ngrok output

Example ngrok output:
```
Forwarding  https://abc123.ngrok-free.app -> http://localhost:3000
```

Use the HTTPS URL (`https://abc123.ngrok-free.app`) as your public MCP endpoint.

## Testing

### Run Comprehensive Tests

```bash
node comprehensive-test.js
```

### Manual Testing

Test screenshot capture:
```bash
curl -X POST http://localhost:3000/capture-screenshot \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com",
    "device": "desktop",
    "stealth": true
  }'
```

Test mobile capture:
```bash
curl -X POST http://localhost:3000/capture-screenshot \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com",
    "device": "mobile",
    "stealth": true
  }'
```

### Test Coverage
- Basic screenshot functionality
- Device simulation
- Stealth mode operation
- Error handling
- Different image formats
- Various wait times
- Full-page vs viewport captures

## File Structure

```
browser-automation-mcp/
├── index.js                 # Core BrowserSnapshotAgent class
├── mcp-http-server.js       # MCP HTTP server implementation
├── mcp-server-complete.js   # Complete MCP server example
├── comprehensive-test.js    # Test suite
├── package.json            # Project configuration
├── README.md              # This file
└── snapshots/             # Output directory for screenshots
```

## Error Handling

The agent includes comprehensive error handling for:
- Invalid URLs
- Network timeouts
- Puppeteer launch failures
- File system errors
- MCP protocol errors

All errors are properly formatted and returned with appropriate HTTP status codes.

## Performance Optimization

- Configurable timeouts prevent hanging operations
- Browser instances are properly managed and cleaned up
- Stealth mode is optional to balance performance vs detection avoidance
- Efficient file naming with timestamps prevents conflicts

## License

MIT License

## Contributing

Contributions are welcome! Please ensure all tests pass before submitting pull requests.

## Author

pranjalll.k

## Support

For issues and questions, please check the comprehensive test suite and example implementations provided in this repository.

---

*Built by pranjalll.k for advanced browser automation and MCP integration*