#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';

// Configuration - These should be set via environment variables
const AGENTCORE_GATEWAY_URL = process.env.AGENTCORE_GATEWAY_URL || 'http://localhost:8080';

interface AgentcoreResponse {
    success: boolean;
    data?: any;
    error?: string;
}

class AgentcoreMCPServer {
    private server: Server;
    private gatewayUrl: string;

    constructor() {
        this.gatewayUrl = AGENTCORE_GATEWAY_URL;
        this.server = new Server(
            {
                name: 'agentcore-mcp-server',
                version: '1.0.0',
            },
            {
                capabilities: {
                    tools: {},
                },
            }
        );

        this.setupToolHandlers();

        // Error handling
        this.server.onerror = (error) => console.error('[MCP Error]', error);
        process.on('SIGINT', async () => {
            await this.server.close();
            process.exit(0);
        });
    }

    private setupToolHandlers() {
        // List available tools
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            return {
                tools: this.getTools(),
            };
        });

        // Handle tool calls
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;

            try {
                switch (name) {
                    case 'agentcore_invoke_primary':
                        return await this.invokePrimary(args);

                    case 'agentcore_invoke_secondary':
                        return await this.invokeSecondary(args);

                    case 'agentcore_invoke_processing':
                        return await this.invokeProcessing(args);

                    case 'agentcore_get_agent':
                        return await this.getAgent(args);

                    case 'agentcore_create_agent':
                        return await this.createAgent(args);

                    case 'agentcore_list_agents':
                        return await this.listAgents();

                    case 'agentcore_gateway_health':
                        return await this.checkGatewayHealth();

                    default:
                        throw new Error(`Unknown tool: ${name}`);
                }
            } catch (error: any) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error: ${error.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        });
    }

    private getTools(): Tool[] {
        return [
            {
                name: 'agentcore_invoke_primary',
                description: 'Invoke primary agent services through the Agentcore Gateway',
                inputSchema: {
                    type: 'object',
                    properties: {
                        action: {
                            type: 'string',
                            description: 'The action to perform on primary agents',
                        },
                        payload: {
                            type: 'object',
                            description: 'Payload data for the action',
                        },
                    },
                    required: ['action'],
                },
            },
            {
                name: 'agentcore_invoke_secondary',
                description: 'Invoke secondary agent services through the Agentcore Gateway',
                inputSchema: {
                    type: 'object',
                    properties: {
                        action: {
                            type: 'string',
                            description: 'The action to perform on secondary agents',
                        },
                        payload: {
                            type: 'object',
                            description: 'Payload data for the action',
                        },
                    },
                    required: ['action'],
                },
            },
            {
                name: 'agentcore_invoke_processing',
                description: 'Invoke agent processing services through the Agentcore Gateway',
                inputSchema: {
                    type: 'object',
                    properties: {
                        taskType: {
                            type: 'string',
                            description: 'Type of processing task',
                        },
                        data: {
                            type: 'object',
                            description: 'Data to be processed',
                        },
                    },
                    required: ['taskType', 'data'],
                },
            },
            {
                name: 'agentcore_get_agent',
                description: 'Get details of a specific agent',
                inputSchema: {
                    type: 'object',
                    properties: {
                        agentId: {
                            type: 'string',
                            description: 'The unique identifier of the agent',
                        },
                    },
                    required: ['agentId'],
                },
            },
            {
                name: 'agentcore_create_agent',
                description: 'Create a new agent in the Agentcore system',
                inputSchema: {
                    type: 'object',
                    properties: {
                        name: {
                            type: 'string',
                            description: 'Name of the agent',
                        },
                        type: {
                            type: 'string',
                            description: 'Type of agent (primary, secondary, processing)',
                        },
                        config: {
                            type: 'object',
                            description: 'Agent configuration',
                        },
                    },
                    required: ['name', 'type'],
                },
            },
            {
                name: 'agentcore_list_agents',
                description: 'List all agents in the Agentcore system',
                inputSchema: {
                    type: 'object',
                    properties: {},
                },
            },
            {
                name: 'agentcore_gateway_health',
                description: 'Check the health status of the Agentcore Gateway',
                inputSchema: {
                    type: 'object',
                    properties: {},
                },
            },
        ];
    }

    private async invokePrimary(args: any) {
        const response = await this.callGateway('/api/primary/invoke', 'POST', args);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async invokeSecondary(args: any) {
        const response = await this.callGateway('/api/secondary/invoke', 'POST', args);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async invokeProcessing(args: any) {
        const response = await this.callGateway('/api/processing/process', 'POST', args);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async getAgent(args: any) {
        const { agentId } = args;
        const response = await this.callGateway(`/agents/${agentId}`, 'GET');
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async createAgent(args: any) {
        const response = await this.callGateway('/agents', 'POST', args);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async listAgents() {
        const response = await this.callGateway('/agents', 'GET');
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(response.data, null, 2),
                },
            ],
        };
    }

    private async checkGatewayHealth() {
        try {
            const response = await axios.get(`${this.gatewayUrl}/health`, {
                timeout: 5000,
            });
            return {
                content: [
                    {
                        type: 'text',
                        text: `Gateway Status: ${response.status === 200 ? 'Healthy' : 'Unhealthy'}\n${JSON.stringify(response.data, null, 2)}`,
                    },
                ],
            };
        } catch (error: any) {
            return {
                content: [
                    {
                        type: 'text',
                        text: `Gateway Health Check Failed: ${error.message}`,
                    },
                ],
            };
        }
    }

    private async callGateway(
        path: string,
        method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
        data?: any
    ): Promise<AgentcoreResponse> {
        try {
            const url = `${this.gatewayUrl}${path}`;
            const response = await axios({
                method,
                url,
                data,
                timeout: 30000,
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            return {
                success: true,
                data: response.data,
            };
        } catch (error: any) {
            console.error(`Gateway call failed: ${error.message}`);
            return {
                success: false,
                error: error.response?.data?.message || error.message,
            };
        }
    }

    async run() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error('Agentcore MCP Server running on stdio');
    }
}

// Start the server
const server = new AgentcoreMCPServer();
server.run().catch(console.error);
