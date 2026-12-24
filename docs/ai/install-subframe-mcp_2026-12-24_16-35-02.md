# Walkthrough: Install Subframe MCP

- **Date/Time:** 2026-12-24 16:35:02 +05:30
- **Workspace:** `d:\My B.Tech\hobbis work\UX-Portfolio`
- **Requested MCP URL:** `https://mcp.subframe.com/mcp`
- **Status:** Completed — official Subframe plugin installed, connected, and verified

## 1. Request Summary

Install the remote Subframe MCP server (`https://mcp.subframe.com/mcp`) in Antigravity.

## 2. Checks Performed

1. Read Antigravity's MCP guide (`agy-customizations/docs/mcp_servers.md`):
   - **Global config location:** `~/.gemini/config/mcp_config.json`
   - **Plugin config location:** `plugins/<plugin_name>/mcp_config.json`
   - **Supported transports:** Stdio and Streamable HTTP (`url`).
2. Checked existing MCP configuration files:
   - `C:\Users\yashk\.gemini\config\mcp_config.json` is currently empty.
   - `C:\Users\yashk\.gemini\antigravity\mcp_config.json` contains a legacy `StitchMCP` entry (credentials omitted here).
3. Checked the Antigravity Agent Marketplace for `subframe`:
   - Found official partner plugin: `antigravity-plugins-partners/plugin/subframe` (**Subframe**).
4. Looked up setup requirements for `https://mcp.subframe.com/mcp`:
   - Uses **Streamable HTTP** transport.
   - Authenticates via **hosted OAuth** (no static API key).

## 3. Recommended Approach

Install the official **Subframe** partner plugin (`antigravity-plugins-partners/plugin/subframe`) directly from the plugin card in chat, which handles plugin setup and authentication without manual config edits.

## 4. Manual Alternative (If Preferred)

If the user prefers a manual global config entry instead of the plugin, add the following to `C:\Users\yashk\.gemini\config\mcp_config.json`:

```json
{
  "mcpServers": {
    "subframe": {
      "url": "https://mcp.subframe.com/mcp"
    }
  }
}
```

## 5. Completion & Verification

- The user installed the official **Subframe** plugin (`antigravity-plugins-partners/plugin/subframe`) from the Marketplace card.
- Verified connectivity by calling the `subframe_subframe` MCP tool `list_projects`.
- Result: authenticated and connected (`{"projects": []}` — no Subframe projects created yet).
- All Subframe MCP tools are now active and ready to use.
