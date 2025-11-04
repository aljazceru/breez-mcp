import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

import {
	connect,
	defaultConfig,
	Network,
	BreezSdk,
	SendPaymentOptions,
	OnchainConfirmationSpeed,
} from '@breeztech/breez-sdk-spark';

// SDK instance cache per workflow execution
const sdkCache = new Map<string, BreezSdk>();

export class Breez implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Breez',
		name: 'breez',
		icon: 'file:breez.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Interact with Breez Lightning wallet using Spark SDK',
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
			{
				displayName: 'Payment Method',
				name: 'paymentMethod',
				type: 'options',
				displayOptions: {
					show: {
						operation: ['sendPayment'],
					},
				},
				options: [
					{
						name: 'Lightning (BOLT11)',
						value: 'bolt11',
						description: 'Pay via Lightning Network',
					},
					{
						name: 'On-Chain (Bitcoin Address)',
						value: 'onchain',
						description: 'Pay to Bitcoin address',
					},
					{
						name: 'Spark Network',
						value: 'spark',
						description: 'Pay via Spark Network',
					},
				],
				default: 'bolt11',
				description: 'Payment method to use',
			},
			{
				displayName: 'Confirmation Speed',
				name: 'confirmationSpeed',
				type: 'options',
				displayOptions: {
					show: {
						operation: ['sendPayment'],
						paymentMethod: ['onchain'],
					},
				},
				options: [
					{
						name: 'Fast',
						value: 'fast',
					},
					{
						name: 'Medium',
						value: 'medium',
					},
					{
						name: 'Slow',
						value: 'slow',
					},
				],
				default: 'medium',
				description: 'On-chain confirmation speed (affects fees)',
			},
			{
				displayName: 'Timeout (seconds)',
				name: 'timeout',
				type: 'number',
				displayOptions: {
					show: {
						operation: ['sendPayment'],
						paymentMethod: ['bolt11'],
					},
				},
				default: 10,
				description: 'Payment completion timeout in seconds',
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
			{
				displayName: 'Sort Ascending',
				name: 'sortAscending',
				type: 'boolean',
				displayOptions: {
					show: {
						operation: ['listPayments'],
					},
				},
				default: false,
				description: 'Whether to sort payments in ascending order (oldest first)',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const credentials = await this.getCredentials('breezApi');

		const apiKey = credentials.apiKey as string;
		const mnemonic = credentials.mnemonic as string;
		const network = credentials.network as string;
		const storageDir = credentials.storageDir as string;

		// Create a cache key based on credentials
		const cacheKey = `${apiKey.substring(0, 10)}-${network}`;

		// Get or create SDK instance
		let sdk: BreezSdk;
		try {
			if (!sdkCache.has(cacheKey)) {
				// Initialize SDK
				const config = defaultConfig(
					network === 'testnet' ? Network.Testnet : Network.Mainnet,
				);
				config.apiKey = apiKey;

				sdk = await connect({
					config,
					seed: { type: 'mnemonic', mnemonic },
					storageDir,
				});

				sdkCache.set(cacheKey, sdk);
			} else {
				sdk = sdkCache.get(cacheKey)!;
			}
		} catch (error) {
			throw new NodeOperationError(
				this.getNode(),
				`Failed to connect to Breez SDK: ${error.message}`,
			);
		}

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: any;

				switch (operation) {
					case 'getBalance': {
						const info = await sdk.getInfo({ ensureSynced: true });
						responseData = {
							balance_sat: info.balanceSats || 0,
							pending_incoming_sat: info.pendingIncomingSats || 0,
							pending_outgoing_sat: info.pendingOutgoingSats || 0,
							max_payable_sat: info.maxPayableSats || 0,
							max_receivable_sat: info.maxReceivableSats || 0,
							balance_formatted: `${info.balanceSats || 0} sats`,
						};
						break;
					}

					case 'getNodeInfo': {
						const info = await sdk.getInfo({ ensureSynced: true });
						responseData = {
							node_id: info.id || null,
							network: network,
							balance_sat: info.balanceSats || 0,
							pending_incoming_sat: info.pendingIncomingSats || 0,
							pending_outgoing_sat: info.pendingOutgoingSats || 0,
							max_payable_sat: info.maxPayableSats || 0,
							max_receivable_sat: info.maxReceivableSats || 0,
							synced: true,
						};
						break;
					}

					case 'sendPayment': {
						const invoice = this.getNodeParameter('invoice', i) as string;
						const paymentMethod = this.getNodeParameter('paymentMethod', i) as string;

						// Prepare payment
						const prepareResponse = await sdk.prepareSendPayment({
							paymentRequest: invoice,
						});

						// Send payment based on method
						let options: SendPaymentOptions | undefined;

						if (paymentMethod === 'bolt11') {
							const timeout = this.getNodeParameter('timeout', i) as number;
							options = {
								type: 'bolt11Invoice',
								preferSpark: false,
								completionTimeoutSecs: timeout,
							};
						} else if (paymentMethod === 'onchain') {
							const confirmationSpeed = this.getNodeParameter(
								'confirmationSpeed',
								i,
							) as string;
							const speedMap: Record<string, OnchainConfirmationSpeed> = {
								fast: OnchainConfirmationSpeed.Fast,
								medium: OnchainConfirmationSpeed.Medium,
								slow: OnchainConfirmationSpeed.Slow,
							};
							options = {
								type: 'bitcoinAddress',
								confirmationSpeed: speedMap[confirmationSpeed],
							};
						}
						// For Spark, options is undefined

						const sendResponse = await sdk.sendPayment({
							prepareResponse,
							options,
						});

						const payment = sendResponse.payment;
						responseData = {
							status: 'success',
							message: 'Payment sent successfully',
							id: payment?.id,
							timestamp: payment?.timestamp,
							amount_sat: payment?.amount,
							fees_sat: payment?.fees,
							payment_type: payment?.paymentType,
							destination: payment?.destination,
							tx_id: payment?.txId,
						};
						break;
					}

					case 'createInvoice': {
						const amountSats = this.getNodeParameter('amountSats', i) as number;
						const description = this.getNodeParameter('description', i) as string;

						const response = await sdk.receivePayment({
							paymentMethod: {
								type: 'bolt11Invoice',
								description,
								amountSats,
							},
						});

						responseData = {
							status: 'success',
							message: 'Invoice created successfully',
							invoice: response.paymentRequest,
							amount_sat: amountSats,
							description,
							fee_sat: response.feeSats,
						};
						break;
					}

					case 'listPayments': {
						const limit = this.getNodeParameter('limit', i) as number;
						const sortAscending = this.getNodeParameter('sortAscending', i) as boolean;

						const response = await sdk.listPayments({
							limit,
							sortAscending,
						});

						const payments = (response.payments || []).map((payment: any) => ({
							id: payment.id,
							timestamp: payment.timestamp,
							amount_sat: payment.amount,
							fees_sat: payment.fees,
							payment_type: payment.paymentType,
							status: payment.status,
							destination: payment.destination,
							tx_id: payment.txId,
							type:
								payment.paymentType === 'PaymentType.SEND'
									? 'sent'
									: payment.paymentType === 'PaymentType.RECEIVE'
										? 'received'
										: payment.paymentType,
						}));

						responseData = {
							payments,
							total_count: payments.length,
						};
						break;
					}

					default:
						throw new NodeOperationError(
							this.getNode(),
							`Unknown operation: ${operation}`,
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
