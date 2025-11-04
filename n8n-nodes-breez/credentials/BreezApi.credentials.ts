import {
	ICredentialType,
	INodeProperties,
	ICredentialTestFunctions,
	ICredentialsDecrypted,
	INodeCredentialTestResult,
} from 'n8n-workflow';

export class BreezApi implements ICredentialType {
	name = 'breezApi';
	displayName = 'Breez API';
	documentationUrl = 'https://breez.technology';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			required: true,
			description: 'Breez API key - request one at https://breez.technology/request-api-key/',
		},
		{
			displayName: 'Mnemonic',
			name: 'mnemonic',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			required: true,
			description: '12-word mnemonic seed phrase for your wallet',
			placeholder: 'word1 word2 word3 ... word12',
		},
		{
			displayName: 'Network',
			name: 'network',
			type: 'options',
			options: [
				{
					name: 'Mainnet',
					value: 'mainnet',
				},
				{
					name: 'Testnet',
					value: 'testnet',
				},
			],
			default: 'mainnet',
			description: 'Bitcoin network to connect to',
		},
		{
			displayName: 'Storage Directory',
			name: 'storageDir',
			type: 'string',
			default: '/tmp/breez-n8n',
			description: 'Directory for wallet data storage (must be writable)',
		},
	];

	async test(
		this: ICredentialTestFunctions,
		credential: ICredentialsDecrypted,
	): Promise<INodeCredentialTestResult> {
		const credentials = credential.data as {
			apiKey: string;
			mnemonic: string;
			network: string;
			storageDir: string;
		};

		try {
			// Validate that required fields are present
			if (!credentials.apiKey || !credentials.mnemonic) {
				return {
					status: 'Error',
					message: 'API Key and Mnemonic are required',
				};
			}

			// Validate mnemonic format (should be 12 words)
			const words = credentials.mnemonic.trim().split(/\s+/);
			if (words.length !== 12) {
				return {
					status: 'Error',
					message: 'Mnemonic must be exactly 12 words',
				};
			}

			return {
				status: 'OK',
				message: 'Credentials validated successfully',
			};
		} catch (error) {
			return {
				status: 'Error',
				message: `Credential test failed: ${error.message}`,
			};
		}
	}
}
