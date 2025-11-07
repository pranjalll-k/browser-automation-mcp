import { BrowserSnapshotAgent } from './index.js';

/**
 * Test script for Browser Automation MCP
 * Bhindi Platform Integration Demo
 */
async function runTests() {
  console.log('🧪 Running Browser Automation MCP Tests\n');

  // Test configuration
  const testConfig = {
    outputDir: './test-snapshots',
    waitTime: 1000,
    fullPage: true,
    format: 'png'
  };

  const testUrls = [
    'https://example.com'
  ];

  const testViewports = [
    { width: 1920, height: 1080, label: 'desktop' },
    { width: 375, height: 667, label: 'mobile' }
  ];

  const agent = new BrowserSnapshotAgent(testConfig);

  try {
    console.log('🔧 Test 1: Initialize browser');
    await agent.initialize();
    console.log('✅ Browser initialized successfully\n');

    console.log('📸 Test 2: Capture test screenshots');
    const results = await agent.captureMultiple(testUrls, testViewports);
    console.log(`✅ Captured ${results.successful.length} screenshots\n`);

    if (results.failed.length > 0) {
      console.error(`❌ ${results.failed.length} captures failed\n`);
      process.exit(1);
    }

    console.log('🎉 All tests passed!');
    console.log('🚀 Browser Automation MCP is ready for Bhindi Platform integration!');
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    await agent.close();
  }
}

runTests().catch(console.error);