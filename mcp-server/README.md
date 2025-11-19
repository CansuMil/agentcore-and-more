# Agentcore MCP Server

A Model Context Protocol (MCP) server that interfaces with the Agentcore Gateway infrastructure.

## Overview

This MCP server provides tools to interact with Agentcore's gateway and agent management system. It exposes various capabilities through the MCP protocol, allowing AI assistants to:

- Invoke primary, secondary, and processing agent services
- Manage agents (create, read, list)
- Check gateway health status

## Architecture

```
┌─────────────────┐
│   MCP Client    │
│  (AI Assistant) │
└────────┬────────┘
         │ MCP Protocol
         │ (stdio)
         │
┌────────▼────────┐
│   MCP Server    │
│  (This Service) │
└────────┬────────┘
         │ HTTP/REST
         │
┌────────▼────────────────┐
│  Agentcore Gateway      │
│  (Load Balancer)        │
└─────────────────────────┘
         │
         ├─► Primary Targets
         ├─► Secondary Targets
         └─► Processing Targets
```

## Installation

```bash
npm install
```

## Configuration

Set the following environment variable:

```bash
export AGENTCORE_GATEWAY_URL=http://your-gateway-url:8080
```

Default: `http://localhost:8080`

## Usage

### Build

```bash
npm run build
```

### Start the Server

```bash
npm start
```

### Development Mode

```bash
npm run dev
```

## Available Tools

### 1. `agentcore_invoke_primary`
Invoke primary agent services through the Agentcore Gateway.

**Parameters:**
- `action` (string, required): The action to perform
- `payload` (object, optional): Payload data for the action

### 2. `agentcore_invoke_secondary`
Invoke secondary agent services through the Agentcore Gateway.

**Parameters:**
- `action` (string, required): The action to perform
- `payload` (object, optional): Payload data for the action

### 3. `agentcore_invoke_processing`
Invoke agent processing services through the Agentcore Gateway.

**Parameters:**
- `taskType` (string, required): Type of processing task
- `data` (object, required): Data to be processed

### 4. `agentcore_get_agent`
Get details of a specific agent.

**Parameters:**
- `agentId` (string, required): The unique identifier of the agent

### 5. `agentcore_create_agent`
Create a new agent in the Agentcore system.

**Parameters:**
- `name` (string, required): Name of the agent
- `type` (string, required): Type of agent (primary, secondary, processing)
- `config` (object, optional): Agent configuration

### 6. `agentcore_list_agents`
List all agents in the Agentcore system.

**Parameters:** None

### 7. `agentcore_gateway_health`
Check the health status of the Agentcore Gateway.

**Parameters:** None

## Integration with Claude Desktop

Add this server to your Claude Desktop configuration:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "agentcore": {
      "command": "node",
      "args": ["/path/to/agentcore-and-more/mcp-server/dist/index.js"],
      "env": {
        "AGENTCORE_GATEWAY_URL": "http://your-gateway-url:8080"
      }
    }
  }
}
```

## Gateway Endpoints

The MCP server communicates with the following Agentcore Gateway endpoints:

- `/api/primary/invoke` - Primary agent services
- `/api/secondary/invoke` - Secondary agent services
- `/api/processing/process` - Processing services
- `/agents` - Agent management (CRUD operations)
- `/health` - Health check endpoint

## Development

The server uses:
- **@modelcontextprotocol/sdk**: MCP protocol implementation
- **axios**: HTTP client for gateway communication
- **TypeScript**: Type-safe development

## Error Handling

All tool calls include comprehensive error handling. Errors are returned in the MCP response format with descriptive messages.

## License

MIT
