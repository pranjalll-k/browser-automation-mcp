#!/usr/bin/env node

import { BrowserSnapshotAgent } from './index.js';
import fs from 'fs/promises';

/**
 * Comprehensive Test Suite for Browser Automation MCP
 * Testing against https://bhindi.io/ - Complete Feature Coverage
 */

class ComprehensiveMCPTest {
  constructor() {
    this.testResults = [];
    this.baseUrl = 'https://bhindi.io/';
    this.testConfig = {
      outputDir: './comprehensive-test-snapshots',
      waitTime: 2000,
      fullPage: true,
      format: 'png',
      quality: 90
    };
  }

  async logResult(test, success, details = '') {
    const result = { test, success, details, timestamp: new Date().toISOString() };
    this.testResults.push(result);
    const status = success ? '✅' : '❌';
    console.log(`${status} ${test}: ${details}`);
  }

  async test1_BasicSnapshot() {
    console.log('\n🧪 Test 1: Basic Single Snapshot');
    const agent = new BrowserSnapshotAgent(this.testConfig);
    
    try {
      await agent.initialize();
      const viewport = { width: 1920, height: 1080, label: 'desktop' };
      const filepath = await agent.captureSnapshot(this.baseUrl, viewport);
      
      // Verify file exists
      await fs.access(filepath);
      await this.logResult('Basic Snapshot', true, `Captured to ${filepath}`);
      
      await agent.close();
      return true;
    } catch (error) {
      await this.logResult('Basic Snapshot', false, error.message);
      return false;
    }
  }

  async test2_ResponsiveSet() {
    console.log('\n🧪 Test 2: Responsive Viewport Set');
    const agent = new BrowserSnapshotAgent(this.testConfig);
    
    try {
      await agent.initialize();
      
      const responsiveViewports = [
        { width: 1920, height: 1080, label: 'desktop-fullhd' },
        { width: 1366, height: 768, label: 'desktop-hd' },
        { width: 768, height: 1024, label: 'tablet-portrait' },
        { width: 1024, height: 768, label: 'tablet-landscape' },
        { width: 414, height: 896, label: 'mobile-large' },
        { width: 375, height: 667, label: 'mobile-medium' },
        { width: 360, height: 640, label: 'mobile-small' }
      ];
      
      const results = await agent.captureMultiple([this.baseUrl], responsiveViewports);
      
      await this.logResult('Responsive Set', 
        results.successful.length === 7 && results.failed.length === 0, 
        `${results.successful.length}/7 viewports successful`);
      
      await agent.close();
      return results.successful.length === 7;
    } catch (error) {
      await this.logResult('Responsive Set', false, error.message);
      return false;
    }
  }

  async test3_MultipleFormats() {
    console.log('\n🧪 Test 3: Different Image Formats');
    let allSuccess = true;
    
    // Test PNG
    try {
      const pngAgent = new BrowserSnapshotAgent({
        ...this.testConfig,
        format: 'png'
      });
      await pngAgent.initialize();
      const viewport = { width: 1280, height: 720, label: 'hd' };
      await pngAgent.captureSnapshot(this.baseUrl, viewport);
      await pngAgent.close();
      await this.logResult('PNG Format', true, 'PNG capture successful');
    } catch (error) {
      await this.logResult('PNG Format', false, error.message);
      allSuccess = false;
    }
    
    // Test JPEG
    try {
      const jpegAgent = new BrowserSnapshotAgent({
        ...this.testConfig,
        format: 'jpeg',
        quality: 85
      });
      await jpegAgent.initialize();
      const viewport = { width: 1280, height: 720, label: 'hd' };
      await jpegAgent.captureSnapshot(this.baseUrl, viewport);
      await jpegAgent.close();
      await this.logResult('JPEG Format', true, 'JPEG capture successful');
    } catch (error) {
      await this.logResult('JPEG Format', false, error.message);
      allSuccess = false;
    }
    
    return allSuccess;
  }

  async test4_StealthMode() {
    console.log('\n🧪 Test 4: Stealth Mode Testing');
    const stealthAgent = new BrowserSnapshotAgent({
      ...this.testConfig,
      stealth: true
    });
    
    try {
      await stealthAgent.initialize();
      const viewport = { width: 1920, height: 1080, label: 'stealth-desktop' };
      const filepath = await stealthAgent.captureSnapshot(this.baseUrl, viewport);
      
      // Verify file exists
      await fs.access(filepath);
      await this.logResult('Stealth Mode', true, `Stealth capture to ${filepath}`);
      
      await stealthAgent.close();
      return true;
    } catch (error) {
      await this.logResult('Stealth Mode', false, error.message);
      return false;
    }
  }

  async test5_FullPageVsViewport() {
    console.log('\n🧪 Test 5: Full Page vs Viewport Capture');
    let allSuccess = true;
    
    // Full page capture
    try {
      const fullPageAgent = new BrowserSnapshotAgent({
        ...this.testConfig,
        fullPage: true
      });
      await fullPageAgent.initialize();
      const viewport = { width: 1200, height: 800, label: 'fullpage' };
      await fullPageAgent.captureSnapshot(this.baseUrl, viewport);
      await fullPageAgent.close();
      await this.logResult('Full Page Capture', true, 'Full page capture successful');
    } catch (error) {
      await this.logResult('Full Page Capture', false, error.message);
      allSuccess = false;
    }
    
    // Viewport only capture
    try {
      const viewportAgent = new BrowserSnapshotAgent({
        ...this.testConfig,
        fullPage: false
      });
      await viewportAgent.initialize();
      const viewport = { width: 1200, height: 800, label: 'viewport-only' };
      await viewportAgent.captureSnapshot(this.baseUrl, viewport);
      await viewportAgent.close();
      await this.logResult('Viewport Only Capture', true, 'Viewport-only capture successful');
    } catch (error) {
      await this.logResult('Viewport Only Capture', false, error.message);
      allSuccess = false;
    }
    
    return allSuccess;
  }

  async test6_WaitTimeVariations() {
    console.log('\n🧪 Test 6: Different Wait Times');
    let allSuccess = true;
    
    const waitTimes = [500, 1000, 3000];
    
    for (const waitTime of waitTimes) {
      try {
        const agent = new BrowserSnapshotAgent({
          ...this.testConfig,
          waitTime
        });
        await agent.initialize();
        const viewport = { width: 1024, height: 768, label: `wait-${waitTime}ms` };
        await agent.captureSnapshot(this.baseUrl, viewport);
        await agent.close();
        await this.logResult(`Wait Time ${waitTime}ms`, true, `Capture with ${waitTime}ms wait successful`);
      } catch (error) {
        await this.logResult(`Wait Time ${waitTime}ms`, false, error.message);
        allSuccess = false;
      }
    }
    
    return allSuccess;
  }

  async test7_ErrorHandling() {
    console.log('\n🧪 Test 7: Error Handling');
    const agent = new BrowserSnapshotAgent(this.testConfig);
    
    try {
      await agent.initialize();
      
      // Test with invalid URL
      try {
        const viewport = { width: 1920, height: 1080, label: 'invalid' };
        await agent.captureSnapshot('https://this-domain-does-not-exist-12345.com', viewport);
        await this.logResult('Error Handling', false, 'Should have failed with invalid URL');
        return false;
      } catch (error) {
        await this.logResult('Error Handling', true, 'Correctly handled invalid URL error');
      }
      
      await agent.close();
      return true;
    } catch (error) {
      await this.logResult('Error Handling', false, error.message);
      return false;
    }
  }

  async test8_BatchProcessing() {
    console.log('\n🧪 Test 8: Batch Processing Multiple URLs');
    const agent = new BrowserSnapshotAgent(this.testConfig);
    
    try {
      await agent.initialize();
      
      const urls = [
        this.baseUrl,
        'https://example.com'
      ];
      
      const viewports = [
        { width: 1920, height: 1080, label: 'desktop' },
        { width: 375, height: 667, label: 'mobile' }
      ];
      
      const results = await agent.captureMultiple(urls, viewports);
      const expectedTotal = urls.length * viewports.length;
      
      await this.logResult('Batch Processing', 
        results.successful.length === expectedTotal, 
        `${results.successful.length}/${expectedTotal} captures successful`);
      
      await agent.close();
      return results.successful.length === expectedTotal;
    } catch (error) {
      await this.logResult('Batch Processing', false, error.message);
      return false;
    }
  }

  async generateTestReport() {
    console.log('\n' + '='.repeat(80));
    console.log('🎯 COMPREHENSIVE TEST REPORT FOR BHINDI.IO');
    console.log('='.repeat(80));
    
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    console.log(`\n📊 Summary:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   ✅ Passed: ${passedTests}`);
    console.log(`   ❌ Failed: ${failedTests}`);
    console.log(`   📈 Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    
    if (failedTests > 0) {
      console.log('\n❌ Failed Tests:');
      this.testResults
        .filter(r => !r.success)
        .forEach(r => console.log(`   - ${r.test}: ${r.details}`));
    }
    
    console.log('\n✅ Passed Tests:');
    this.testResults
      .filter(r => r.success)
      .forEach(r => console.log(`   - ${r.test}: ${r.details}`));
    
    console.log('\n📁 Test artifacts saved to:', this.testConfig.outputDir);
    console.log('='.repeat(80));
    
    // Save report to file
    const reportData = {
      testRun: {
        timestamp: new Date().toISOString(),
        targetUrl: this.baseUrl,
        totalTests,
        passedTests,
        failedTests,
        successRate: ((passedTests / totalTests) * 100).toFixed(1) + '%'
      },
      results: this.testResults
    };
    
    await fs.writeFile(
      `${this.testConfig.outputDir}/test-report.json`, 
      JSON.stringify(reportData, null, 2)
    );
    
    return passedTests === totalTests;
  }

  async runAllTests() {
    console.log('🚀 Starting Comprehensive MCP Browser Automation Tests');
    console.log(`🎯 Target URL: ${this.baseUrl}`);
    console.log('='.repeat(80));
    
    // Ensure test directory exists
    try {
      await fs.mkdir(this.testConfig.outputDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create test directory:', error);
      return false;
    }
    
    const tests = [
      this.test1_BasicSnapshot,
      this.test2_ResponsiveSet,
      this.test3_MultipleFormats,
      this.test4_StealthMode,
      this.test5_FullPageVsViewport,
      this.test6_WaitTimeVariations,
      this.test7_ErrorHandling,
      this.test8_BatchProcessing
    ];
    
    let allTestsPassed = true;
    
    for (const test of tests) {
      try {
        const result = await test.call(this);
        if (!result) allTestsPassed = false;
      } catch (error) {
        console.error(`Test failed with exception: ${error.message}`);
        allTestsPassed = false;
      }
    }
    
    const reportSuccess = await this.generateTestReport();
    
    if (allTestsPassed && reportSuccess) {
      console.log('\n🎉 ALL TESTS PASSED! MCP Browser Automation is fully functional!');
      return true;
    } else {
      console.log('\n⚠️  Some tests failed. Check the report above for details.');
      return false;
    }
  }
}

// Run the comprehensive test suite
async function main() {
  const tester = new ComprehensiveMCPTest();
  const success = await tester.runAllTests();
  process.exit(success ? 0 : 1);
}

main().catch(console.error);