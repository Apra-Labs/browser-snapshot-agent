# MCP Server Setup Guide

This guide will help you set up the Browser Snapshot Agent as an MCP (Model Context Protocol) server for use with AI assistants.

## What is MCP?

Model Context Protocol (MCP) is an open protocol that enables AI assistants to securely connect to external tools and data sources. By running this agent as an MCP server, you can ask AI assistants like Claude to capture screenshots directly.

## Prerequisites

- Node.js 14 or higher
- npm (comes with Node.js)
- An AI assistant that supports MCP:
  - **Claude Code** in VSCode (recommended for developers)
  - **Claude Desktop** (standalone application)
  - Other MCP-compatible AI assistants

## Quick Start Guide

Choose your platform and follow the corresponding instructions:

| Platform | Configuration Method | Scope |
|----------|---------------------|-------|
| **Claude Code (VSCode)** | CLI: `claude mcp add --scope user` | Global (all projects) |
| **Claude Code (VSCode)** | Create `.mcp.json` in project | Project-specific |
| **Claude Desktop** | Edit `claude_desktop_config.json` | Application-wide |

For most developers using Claude Code in VSCode, the **CLI method with user scope** is recommended for global availability.

## Installation Steps

### 1. Install Dependencies

Navigate to the browser-snapshot-agent directory and install dependencies:

```bash
cd browser-snapshot-agent
npm install
```

This will install:
- Puppeteer (headless browser)
- @modelcontextprotocol/sdk (MCP SDK)

### 2. Test the MCP Server

Verify the server can start:

```bash
npm run mcp
```

You should see: `Browser Snapshot MCP Server running on stdio`

Press Ctrl+C to stop.

### 3. Configure Your AI Assistant

#### For Claude Code in VSCode (Global Configuration)

To make the MCP server available across **all projects** in Claude Code:

**Method 1: Using Claude CLI (Recommended)**

1. **Open a terminal** and run:

```bash
# Get the absolute path to mcp-server.js
# Windows: Use the full path like C:\path\to\browser-snapshot-agent\mcp-server.js
# macOS/Linux: Use the full path like /home/username/browser-snapshot-agent/mcp-server.js

claude mcp add --scope user --transport stdio browser-snapshot node <absolute-path-to-mcp-server.js>
```

**Platform-specific examples:**

**Windows:**
```bash
claude mcp add --scope user --transport stdio browser-snapshot node "C:\Users\YourName\git\browser-snapshot-agent\mcp-server.js"
```

**macOS:**
```bash
claude mcp add --scope user --transport stdio browser-snapshot node "/Users/yourname/projects/browser-snapshot-agent/mcp-server.js"
```

**Linux:**
```bash
claude mcp add --scope user --transport stdio browser-snapshot node "/home/yourname/projects/browser-snapshot-agent/mcp-server.js"
```

2. **Verify the server is connected:**

```bash
claude mcp list
```

You should see:
```
browser-snapshot: node <path> - ✓ Connected
```

3. **Restart VSCode completely** (close and reopen, not just reload window)

4. **Start a new conversation** with Claude Code

5. **Test it** by asking: *"Capture a screenshot of https://example.com"*

**Method 2: Manual Configuration**

If you prefer to manually edit the configuration file:

1. **Locate your `.claude.json` file:**
   - **Windows:** `C:\Users\YourName\.claude.json`
   - **macOS:** `~/.claude.json`
   - **Linux:** `~/.claude.json`

2. **Edit the file** and add the MCP server to the root level (for user-wide configuration):

```json
{
  "mcpServers": {
    "browser-snapshot": {
      "type": "stdio",
      "command": "node",
      "args": ["<absolute-path-to-mcp-server.js>"]
    }
  }
}
```

**Platform-specific path examples:**

**Windows:**
```json
"args": ["C:\\Users\\YourName\\git\\browser-snapshot-agent\\mcp-server.js"]
```

**macOS/Linux:**
```json
"args": ["/Users/yourname/projects/browser-snapshot-agent/mcp-server.js"]
```

3. **Save the file** and **restart VSCode**

**Method 3: Project-Specific Configuration**

To configure the MCP server for a **single project only**:

1. **Create a `.mcp.json` file** in your project root

2. **Add the configuration:**

```json
{
  "mcpServers": {
    "browser-snapshot": {
      "type": "stdio",
      "command": "node",
      "args": ["./mcp-server.js"]
    }
  }
}
```

3. **Restart VSCode**

**Note:** Using `--scope user` or the root-level configuration in `.claude.json` makes the server available globally across all projects.

#### For Claude Desktop

1. **Locate the config file:**
   - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
   - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Linux:** `~/.config/Claude/claude_desktop_config.json`

2. **Edit the config file** (create it if it doesn't exist):

```json
{
  "mcpServers": {
    "browser-snapshot": {
      "command": "node",
      "args": [
        "C:\\absolute\\path\\to\\browser-snapshot-agent\\mcp-server.js"
      ]
    }
  }
}
```

**Important:** Replace `C:\\absolute\\path\\to\\` with the actual absolute path to your browser-snapshot-agent folder.

**Windows Path Example:**
```json
"args": ["C:\\Users\\YourName\\projects\\ai-code-buddy-2\\browser-snapshot-agent\\mcp-server.js"]
```

**macOS/Linux Path Example:**
```json
"args": ["/Users/yourname/projects/ai-code-buddy-2/browser-snapshot-agent/mcp-server.js"]
```

3. **Save the file** and **restart Claude Desktop**.

#### For Other MCP-Compatible AI Assistants

Consult your AI assistant's documentation for MCP server configuration. You'll need:
- **Command:** `node`
- **Arguments:** Path to `mcp-server.js`
- **Transport:** stdio

### 4. Verify the Connection

1. Open your AI assistant (e.g., Claude Desktop)
2. Look for an MCP indicator or tools menu
3. You should see "browser-snapshot" listed as an available MCP server
4. Try asking: *"What MCP tools do you have available?"*

The assistant should list the browser snapshot tools.

## Available MCP Tools

Once configured, your AI assistant can use these tools:

### 1. capture_snapshot

Captures a single screenshot at a specific viewport size.

**Parameters:**
- `url` (required): URL to capture
- `width` (optional, default: 1920): Viewport width in pixels
- `height` (optional, default: 1080): Viewport height in pixels
- `label` (optional): Label for the viewport
- `outputDir` (optional, default: "./snapshots"): Output directory
- `fullPage` (optional, default: true): Capture full page
- `waitTime` (optional, default: 1000): Wait time after page load (ms)
- `format` (optional, default: "png"): Image format (png or jpeg)

**Example prompts:**
- *"Capture a screenshot of https://example.com"*
- *"Take a screenshot of https://mysite.com at 375x667 mobile size"*
- *"Capture https://example.com at 1920x1080 and save to ./screenshots"*

### 2. capture_multiple_viewports

Captures screenshots across multiple viewport sizes.

**Parameters:**
- `url` (required): URL to capture
- `viewports` (optional): Array of viewport configurations
- `outputDir` (optional): Output directory
- `fullPage` (optional): Capture full page
- `waitTime` (optional): Wait time after page load (ms)
- `format` (optional): Image format

**Default viewports:**
- Desktop: 1920x1080
- Tablet: 768x1024
- Mobile: 375x667

**Example prompts:**
- *"Capture https://example.com at mobile, tablet, and desktop sizes"*
- *"Take screenshots of https://myapp.com at 375x667 and 1920x1080"*

### 3. capture_responsive_set

Captures a complete responsive design test with 7 common device sizes.

**Parameters:**
- `url` (required): URL to capture
- `outputDir` (optional): Output directory
- `fullPage` (optional): Capture full page
- `waitTime` (optional): Wait time after page load (ms)

**Includes:**
- Desktop: 1920x1080, 1366x768
- Tablet: 1024x768, 768x1024
- Mobile: 414x896, 375x667, 360x640

**Example prompts:**
- *"Run a full responsive test on https://mysite.com"*
- *"Capture https://example.com at all common device sizes"*

### 4. capture_from_config

Captures screenshots using a configuration file.

**Parameters:**
- `configPath` (optional, default: "./config.json"): Path to config file

**Example prompts:**
- *"Capture screenshots using config.json"*
- *"Use the configuration file at ./my-config.json to take screenshots"*

## Usage Examples

### Basic Screenshot

```
You: Capture a screenshot of https://example.com

AI: I'll capture a screenshot of example.com for you.
[Uses capture_snapshot tool]
Successfully captured! Saved to: ./snapshots/example_com__1920x1080_2025-01-15T10-30-45.png
```

### Responsive Testing

```
You: Test https://myapp.com on mobile and desktop

AI: I'll capture screenshots at mobile and desktop sizes.
[Uses capture_multiple_viewports tool]
Captured 2 snapshots:
- ./snapshots/myapp_com__375x667_mobile_2025-01-15T10-31-12.png
- ./snapshots/myapp_com__1920x1080_desktop_2025-01-15T10-31-15.png
```

### Complete Responsive Set

```
You: Run a full responsive design test on https://example.com

AI: I'll capture screenshots across all common device sizes.
[Uses capture_responsive_set tool]
Captured 7 snapshots across desktop, tablet, and mobile sizes.
Files saved to: ./snapshots/
```

## Troubleshooting

### MCP Server Not Showing Up in Claude Code

1. **Verify the server is registered:**
   ```bash
   claude mcp list
   ```
   If not listed, add it using the `claude mcp add` command

2. **Check connection status:**
   - If status shows "Failed to connect", verify the path is correct
   - Use absolute paths, not relative paths
   - On Windows, use double backslashes: `C:\\path\\to\\file`

3. **Restart properly:**
   - Close VSCode **completely** (not just reload window)
   - Reopen VSCode
   - Start a **new conversation** (existing conversations won't pick up new MCP servers)

4. **Verify in conversation:**
   - Run `/mcp` command in Claude Code
   - Should show: `browser-snapshot: connected`

5. **Check scope:**
   - Use `--scope user` for global availability
   - Use `--scope local` for project-specific (must be in project directory)
   - List with: `claude mcp list`

6. **Remove and re-add if needed:**
   ```bash
   claude mcp remove browser-snapshot -s user
   claude mcp add --scope user --transport stdio browser-snapshot node "<absolute-path>"
   ```

### MCP Server Not Showing Up in Claude Desktop

1. **Check the config file path:** Ensure it's in the correct location for your OS
2. **Verify the absolute path:** Make sure you're using the full absolute path to mcp-server.js
3. **Check JSON syntax:** Ensure your config file is valid JSON (no trailing commas, proper quotes)
4. **Restart completely:** Close and reopen Claude Desktop
5. **Check logs:** Look for MCP-related errors in your AI assistant's logs

### Puppeteer Installation Errors

If Puppeteer fails to install:

**Windows:**
```bash
npm install puppeteer --legacy-peer-deps
```

**macOS/Linux:**
```bash
PUPPETEER_SKIP_DOWNLOAD=true npm install
```

Then install Chromium separately:
```bash
npx puppeteer browsers install chrome
```

### Permission Errors

Ensure the output directory is writable:
```bash
mkdir snapshots
chmod 755 snapshots  # macOS/Linux
```

### Path Issues on Windows

Use double backslashes in JSON:
```json
"args": ["C:\\Users\\Name\\projects\\browser-snapshot-agent\\mcp-server.js"]
```

Or use forward slashes:
```json
"args": ["C:/Users/Name/projects/browser-snapshot-agent/mcp-server.js"]
```

### Testing MCP Server Manually

Test the server manually using the MCP inspector:

```bash
npx @modelcontextprotocol/inspector node mcp-server.js
```

This will open a web interface to test your MCP tools.

## Security Considerations

- The MCP server runs locally on your machine
- It only captures screenshots of URLs you specify
- Screenshots are saved to your local filesystem
- No data is sent to external servers (except the URLs you request to capture)
- The server requires explicit tool calls - it doesn't run automatically

## Advanced Configuration

### Custom Output Directory

Set a default output directory by modifying `mcp-server.js` or passing it in tool parameters.

### Browser Launch Options

Edit `mcp-server.js` to customize Puppeteer launch options:

```javascript
this.browser = await puppeteer.launch({
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage'  // Add for low-memory systems
  ]
});
```

### Environment Variables

Set environment variables for Puppeteer:

```json
{
  "mcpServers": {
    "browser-snapshot": {
      "command": "node",
      "args": ["C:\\path\\to\\mcp-server.js"],
      "env": {
        "PUPPETEER_EXECUTABLE_PATH": "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
      }
    }
  }
}
```

## Support

If you encounter issues:

1. Check this guide's troubleshooting section
2. Review the main [README.md](README.md)
3. Ensure all dependencies are installed: `npm install`
4. Test the standalone CLI mode first: `node index.js --help`
5. Check MCP SDK documentation: https://modelcontextprotocol.io

## Next Steps

- Try different viewport sizes and combinations
- Create custom configuration files for your projects
- Integrate with your CI/CD pipeline
- Use for visual regression testing
- Automate documentation screenshot generation

Enjoy using the Browser Snapshot Agent with your AI assistant!
