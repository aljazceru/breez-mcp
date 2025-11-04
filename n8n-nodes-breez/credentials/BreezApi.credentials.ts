import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class BreezApi implements ICredentialType {
	name = 'breezApi';
	displayName = 'Breez API';
	documentationUrl = 'https://breez.technology';
	properties: INodeProperties[] = [
		{
			displayName: 'MCP Server URL',
			name: 'serverUrl',
			type: 'string',
			default: 'http://localhost:8000',
			description: 'The URL of your Breez MCP server (running in HTTP mode)',
			placeholder: 'http://localhost:8000',
		},
		{
			displayName: 'MCP Endpoint Path',
			name: 'mcpPath',
			type: 'string',
			default: '/mcp',
			description: 'The MCP endpoint path',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.serverUrl}}',
			url: '/health',
			method: 'GET',
		},
		rules: [
			{
				type: 'responseSuccessBody',
				properties: {
					key: 'status',
					value: 'healthy',
					message: 'Connection to Breez MCP server successful',
				},
			},
		],
	};
}
