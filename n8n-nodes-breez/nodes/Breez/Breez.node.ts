import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

export class Breez implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Breez',
		name: 'breez',
		icon: 'file:breez.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Interact with Breez Lightning wallet via MCP server',
		defaults: {
			name: 'Breez',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'breezApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get Balance',
						value: 'getBalance',
						description: 'Get wallet balance',
						action: 'Get wallet balance',
					},
					{
						name: 'Get Node Info',
						value: 'getNodeInfo',
						description: 'Get node information',
						action: 'Get node information',
					},
					{
						name: 'Send Payment',
						value: 'sendPayment',
						description: 'Send a Lightning payment',
						action: 'Send a lightning payment',
					},
					{
						name: 'Create Invoice',
						value: 'createInvoice',
						description: 'Create a Lightning invoice',
						action: 'Create a lightning invoice',
					},
					{
						name: 'List Payments',
						value: 'listPayments',
						description: 'List recent payments',
						action: 'List recent payments',
					},
				],
				default: 'getBalance',
			},
			// Send Payment fields
			{
				displayName: 'Invoice',
				name: 'invoice',
				type: 'string',
				displayOptions: {
					show: {
						operation: ['sendPayment'],
					},
				},
				default: '',
				required: true,
				description: 'BOLT11 invoice to pay',
			},
			// Create Invoice fields
			{
				displayName: 'Amount (Sats)',
				name: 'amountSats',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['createInvoice'],
					},
				},
				default: 1000,
				required: true,
				description: 'Amount in satoshis',
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				displayOptions: {
					show: {
						operation: ['createInvoice'],
					},
				},
				default: 'n8n Payment',
				description: 'Payment description',
			},
			// List Payments fields
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['listPayments'],
					},
				},
				default: 10,
				description: 'Number of payments to return (max 100)',
				typeOptions: {
					minValue: 1,
					maxValue: 100,
				},
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const credentials = await this.getCredentials('breezApi');

		const serverUrl = credentials.serverUrl as string;
		const mcpPath = credentials.mcpPath as string;
		const mcpUrl = `${serverUrl}${mcpPath}`;

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: any;

				// Helper function to call MCP server
				const callMCP = async (toolName: string, args: any = {}) => {
					const response = await this.helpers.httpRequest({
						method: 'POST',
						url: mcpUrl,
						body: {
							jsonrpc: '2.0',
							method: 'tools/call',
							params: {
								name: toolName,
								arguments: args,
							},
							id: i + 1,
						},
						headers: {
							'Content-Type': 'application/json',
						},
					});

					// Extract result from MCP response
					if (response.result && response.result.content) {
						const content = response.result.content;
						if (Array.isArray(content) && content.length > 0) {
							// Parse the text content which contains JSON
							return JSON.parse(content[0].text);
						}
					}
					return response.result || response;
				};

				switch (operation) {
					case 'getBalance':
						responseData = await callMCP('get_balance');
						break;

					case 'getNodeInfo':
						responseData = await callMCP('get_node_info');
						break;

					case 'sendPayment':
						const invoice = this.getNodeParameter('invoice', i) as string;
						responseData = await callMCP('send_payment', { invoice });
						break;

					case 'createInvoice':
						const amountSats = this.getNodeParameter('amountSats', i) as number;
						const description = this.getNodeParameter('description', i) as string;
						responseData = await callMCP('create_invoice', {
							amount_sats: amountSats,
							description,
						});
						break;

					case 'listPayments':
						const limit = this.getNodeParameter('limit', i) as number;
						responseData = await callMCP('list_payments', { limit });
						break;

					default:
						throw new NodeOperationError(
							this.getNode(),
							`Unknown operation: ${operation}`,
							{ itemIndex: i },
						);
				}

				// Check for errors in response
				if (responseData.error || responseData.status === 'error') {
					throw new NodeOperationError(
						this.getNode(),
						responseData.message || responseData.details || 'Operation failed',
						{ itemIndex: i },
					);
				}

				returnData.push({
					json: responseData,
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
