#!/usr/bin/env node

import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class BrowserSnapshotAgent {
  constructor(config = {}) {
    this.config = {
      outputDir: config.outputDir || './snapshots',
      waitTime: config.waitTime || 1000,
      fullPage: config.fullPage !== undefined ? config.fullPage : true,
      format: config.format || 'png',
      quality: config.quality || 90,
      ...config
    };

    this.browser = null;
  }

  /**
   * Initialize the headless browser
   */
  async initialize() {
    console.log('Launching headless browser...');
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    console.log('Browser launched successfully.');
  }

  /**
   * Close the browser
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('Browser closed.');
    }
  }

  /**
   * Ensure output directory exists
   */
  async ensureOutputDir() {
    try {
      await fs.access(this.config.outputDir);
    } catch {
      await fs.mkdir(this.config.outputDir, { recursive: true });
      console.log(`Created output directory: ${this.config.outputDir}`);
    }
  }

  /**
   * Sanitize filename by removing invalid characters
   */
  sanitizeFilename(name) {
    return name.replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
  }

  /**
   * Capture a snapshot of a URL at a specific viewport size
   */
  async captureSnapshot(url, viewport, label = '') {
    await this.ensureOutputDir();

    const page = await this.browser.newPage();

    try {
      console.log(`\nCapturing: ${url}`);
      console.log(`Viewport: ${viewport.width}x${viewport.height} ${label ? `(${label})` : ''}`);

      // Set viewport
      await page.setViewport(viewport);

      // Navigate to URL
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // Wait additional time for any animations or lazy loading
      await new Promise(resolve => setTimeout(resolve, this.config.waitTime));

      // Generate filename
      const urlObj = new URL(url);
      const urlName = this.sanitizeFilename(urlObj.hostname + urlObj.pathname);
      const sizeName = `${viewport.width}x${viewport.height}`;
      const labelName = label ? `_${this.sanitizeFilename(label)}` : '';
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const filename = `${urlName}_${sizeName}${labelName}_${timestamp}.${this.config.format}`;
      const filepath = path.join(this.config.outputDir, filename);

      // Take screenshot
      const screenshotOptions = {
        path: filepath,
        fullPage: this.config.fullPage,
        type: this.config.format
      };

      if (this.config.format === 'jpeg') {
        screenshotOptions.quality = this.config.quality;
      }

      await page.screenshot(screenshotOptions);

      console.log(`✓ Saved: ${filename}`);

      return filepath;
    } catch (error) {
      console.error(`✗ Error capturing ${url} at ${viewport.width}x${viewport.height}:`, error.message);
      throw error;
    } finally {
      await page.close();
    }
  }

  /**
   * Capture snapshots for multiple URLs and viewports
   */
  async captureMultiple(urls, viewports) {
    await this.ensureOutputDir();

    const results = {
      successful: [],
      failed: []
    };

    console.log(`\n${'='.repeat(60)}`);
    console.log(`Starting snapshot capture`);
    console.log(`URLs: ${urls.length}, Viewports: ${viewports.length}`);
    console.log(`Total snapshots to capture: ${urls.length * viewports.length}`);
    console.log(`${'='.repeat(60)}`);

    for (const url of urls) {
      for (const viewport of viewports) {
        try {
          const filepath = await this.captureSnapshot(url, viewport, viewport.label);
          results.successful.push({ url, viewport, filepath });
        } catch (error) {
          results.failed.push({ url, viewport, error: error.message });
        }
      }
    }

    // Print summary
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Capture Summary`);
    console.log(`${'='.repeat(60)}`);
    console.log(`✓ Successful: ${results.successful.length}`);
    console.log(`✗ Failed: ${results.failed.length}`);

    if (results.failed.length > 0) {
      console.log('\nFailed captures:');
      results.failed.forEach(({ url, viewport, error }) => {
        console.log(`  - ${url} (${viewport.width}x${viewport.height}): ${error}`);
      });
    }

    console.log(`\nSnapshots saved to: ${path.resolve(this.config.outputDir)}`);
    console.log(`${'='.repeat(60)}\n`);

    return results;
  }
}

/**
 * Load configuration from file
 */
async function loadConfig(configPath) {
  try {
    const configFile = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configFile);
  } catch (error) {
    console.error(`Error loading config file: ${error.message}`);
    throw error;
  }
}

/**
 * Main CLI function
 */
async function main() {
  const args = process.argv.slice(2);

  // Show help
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Browser Snapshot Agent
======================

Usage:
  node index.js [options]

Options:
  --config <path>     Path to configuration file (default: config.json)
  --url <url>         Single URL to capture (can be used multiple times)
  --output <dir>      Output directory for snapshots (default: ./snapshots)
  --width <px>        Viewport width (can be used multiple times)
  --height <px>       Viewport height (can be used multiple times)
  --wait <ms>         Wait time after page load (default: 1000)
  --format <type>     Image format: png or jpeg (default: png)
  --quality <0-100>   JPEG quality (default: 90)
  --full-page         Capture full page (default: true)
  --help, -h          Show this help message

Examples:
  # Using config file
  node index.js --config config.json

  # Quick single URL capture
  node index.js --url https://example.com --width 1920 --height 1080

  # Multiple viewports
  node index.js --url https://example.com --width 1920 --height 1080 --width 375 --height 667
    `);
    return;
  }

  let config = {
    urls: [],
    viewports: [],
    outputDir: './snapshots',
    waitTime: 1000,
    fullPage: true,
    format: 'png',
    quality: 90
  };

  // Determine config source: explicit --config, CLI args (--url), or default config.json
  const configIndex = args.indexOf('--config');
  const hasCLIUrls = args.includes('--url');

  if (configIndex !== -1 && args[configIndex + 1]) {
    // Explicit config file specified
    const configPath = args[configIndex + 1];
    console.log(`Loading configuration from: ${configPath}`);
    config = await loadConfig(configPath);
  } else if (hasCLIUrls) {
    // CLI args take priority over default config.json
    console.log('Using CLI arguments');

    // Parse URLs
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--url' && args[i + 1]) {
        config.urls.push(args[i + 1]);
      }
    }

    // Parse viewports
    const widths = [];
    const heights = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--width' && args[i + 1]) {
        widths.push(parseInt(args[i + 1]));
      }
      if (args[i] === '--height' && args[i + 1]) {
        heights.push(parseInt(args[i + 1]));
      }
    }

    // Create viewport pairs
    for (let i = 0; i < Math.max(widths.length, heights.length); i++) {
      config.viewports.push({
        width: widths[i] || 1920,
        height: heights[i] || 1080
      });
    }

    // Parse other options
    const outputIndex = args.indexOf('--output');
    if (outputIndex !== -1 && args[outputIndex + 1]) {
      config.outputDir = args[outputIndex + 1];
    }

    const waitIndex = args.indexOf('--wait');
    if (waitIndex !== -1 && args[waitIndex + 1]) {
      config.waitTime = parseInt(args[waitIndex + 1]);
    }

    const formatIndex = args.indexOf('--format');
    if (formatIndex !== -1 && args[formatIndex + 1]) {
      config.format = args[formatIndex + 1];
    }

    const qualityIndex = args.indexOf('--quality');
    if (qualityIndex !== -1 && args[qualityIndex + 1]) {
      config.quality = parseInt(args[qualityIndex + 1]);
    }

    config.fullPage = !args.includes('--no-full-page');
  } else {
    // No CLI args — try default config.json
    try {
      const defaultConfigPath = path.join(__dirname, 'config.json');
      await fs.access(defaultConfigPath);
      console.log('Loading default config.json');
      config = await loadConfig(defaultConfigPath);
    } catch {
      console.error('Error: No URLs specified. Use --url or provide a config file.');
      process.exit(1);
    }
  }

  // Validate configuration
  if (!config.urls || config.urls.length === 0) {
    console.error('Error: No URLs specified. Use --url or provide a config file.');
    process.exit(1);
  }

  if (!config.viewports || config.viewports.length === 0) {
    console.log('No viewports specified, using default: 1920x1080');
    config.viewports = [{ width: 1920, height: 1080, label: 'desktop' }];
  }

  // Create and run agent
  const agent = new BrowserSnapshotAgent(config);

  try {
    await agent.initialize();
    await agent.captureMultiple(config.urls, config.viewports);
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    await agent.close();
  }
}

// Run if called directly (pathToFileURL handles all platforms correctly)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(console.error);
}

export { BrowserSnapshotAgent, loadConfig };
