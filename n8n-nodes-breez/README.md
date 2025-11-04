# n8n-nodes-breez

This is an n8n community node that lets you interact with the Breez Lightning wallet directly using the Breez Spark SDK in your n8n workflows.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Breez](https://breez.technology) provides Lightning Network functionality through their Spark SDK - a self-custodial, end-to-end solution for integrating Lightning payments.

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

### Local Development Installation

1. Navigate to your n8n installation's custom nodes directory:
```bash
cd ~/.n8n/custom
```

2. Clone or copy this package:
```bash
git clone <your-repo-url> n8n-nodes-breez
cd n8n-nodes-breez
```

3. Install dependencies and build:
```bash
npm install
npm run build
```

4. Restart n8n to load the custom node.

### NPM Installation (when published)

```bash
npm install n8n-nodes-breez
```

Then restart n8n.

## Prerequisites

Before using this node, you need:

1. **Breez API Key**: Request a free API key at https://breez.technology/request-api-key/
2. **Wallet Mnemonic**: A 12-word BIP39 mnemonic seed phrase for your Lightning wallet
3. **Writable Storage Directory**: A directory where the node can store wallet data (default: `/tmp/breez-n8n`)

## Credentials

This node requires Breez API credentials. You'll need to configure:

- **API Key**: Your Breez API key (required)
- **Mnemonic**: 12-word seed phrase for your wallet (required)
- **Network**: Choose between Mainnet or Testnet (default: Mainnet)
- **Storage Directory**: Path where wallet data is stored (default: `/tmp/breez-n8n`)

The credential configuration includes validation to ensure the mnemonic is exactly 12 words.

## Operations

This node supports the following operations:

### Get Balance
Get comprehensive wallet balance information including:
- Available balance in satoshis
- Pending incoming/outgoing amounts
- Maximum payable/receivable amounts
- Formatted balance string

**Returns:**
```json
{
  "balance_sat": 100000,
  "pending_incoming_sat": 0,
  "pending_outgoing_sat": 0,
  "max_payable_sat": 95000,
  "max_receivable_sat": 500000,
  "balance_formatted": "100,000 sats"
}
```

### Get Node Info
Retrieve detailed node information including:
- Node ID
- Network (mainnet/testnet)
- Balance information
- Maximum payment capabilities
- Sync status

**Returns:**
```json
{
  "node_id": "03abc...",
  "network": "mainnet",
  "balance_sat": 100000,
  "pending_incoming_sat": 0,
  "pending_outgoing_sat": 0,
  "max_payable_sat": 95000,
  "max_receivable_sat": 500000,
  "synced": true
}
```

### Send Payment
Send a Lightning payment with multiple payment methods:

**Parameters:**
- **Invoice**: The payment request (BOLT11 invoice, Bitcoin address, or Spark address) (required)
- **Payment Method**: Choose from:
  - Lightning (BOLT11) - Traditional Lightning Network payment
  - On-Chain (Bitcoin Address) - Bitcoin on-chain transaction
  - Spark Network - Spark Layer 2 payment
- **Timeout**: Payment completion timeout in seconds (BOLT11 only, default: 10)
- **Confirmation Speed**: Fast/Medium/Slow (On-chain only, affects fees)

**Returns:**
```json
{
  "status": "success",
  "message": "Payment sent successfully",
  "id": "payment_id",
  "timestamp": 1699999999,
  "amount_sat": 1000,
  "fees_sat": 10,
  "payment_type": "Send",
  "destination": "destination_pubkey",
  "tx_id": "transaction_id"
}
```

### Create Invoice
Generate a BOLT11 Lightning invoice:

**Parameters:**
- **Amount (Sats)**: Amount in satoshis (required, minimum: 1)
- **Description**: Payment description (optional, default: "n8n Payment")

**Returns:**
```json
{
  "status": "success",
  "message": "Invoice created successfully",
  "invoice": "lnbc1000n1...",
  "amount_sat": 1000,
  "description": "n8n Payment",
  "fee_sat": 0
}
```

### List Payments
List recent payment history with full details:

**Parameters:**
- **Limit**: Number of payments to return (1-100, default: 10)
- **Sort Ascending**: Sort oldest first (default: false - newest first)

**Returns:**
```json
{
  "payments": [
    {
      "id": "payment_id",
      "timestamp": 1699999999,
      "amount_sat": 1000,
      "fees_sat": 10,
      "payment_type": "PaymentType.SEND",
      "status": "completed",
      "destination": "destination_pubkey",
      "tx_id": "transaction_id",
      "type": "sent"
    }
  ],
  "total_count": 1
}
```

## Usage Examples

### Example 1: Check Balance Before Payment

Create a workflow that:
1. Uses "Get Balance" to check available funds
2. Uses an IF node to evaluate if balance is sufficient
3. If yes, proceeds to "Send Payment" with the invoice
4. Sends a notification with the result

### Example 2: Automated Invoice Generation

Create a workflow that:
1. Receives a webhook with `amount` and `description` parameters
2. Uses "Create Invoice" to generate a Lightning invoice
3. Returns the invoice via webhook response or sends it via email/Telegram

### Example 3: Payment Monitoring Dashboard

Create a workflow that:
1. Runs on a schedule (e.g., every 5 minutes)
2. Uses "List Payments" to fetch recent transactions
3. Filters for new payments since last check
4. Sends notifications for new received payments
5. Updates a database or Google Sheets with payment records

### Example 4: Conditional Lightning Payments

Create a workflow that:
1. Monitors an external condition (API, database, time-based trigger)
2. When condition is met, uses "Create Invoice" for incoming payments
3. Or uses "Send Payment" for outgoing automated payments
4. Logs all transactions to a database

### Example 5: Multi-Network Payment Router

Create a workflow that:
1. Receives payment request with amount and destination
2. Uses "Get Balance" to check available funds
3. Intelligently chooses payment method based on:
   - Amount (Lightning for small, on-chain for large)
   - Urgency (Spark for instant, Lightning for medium, on-chain for slow)
4. Executes payment with optimal settings

## Architecture

This n8n node directly integrates the Breez Spark SDK, providing native Lightning Network functionality without requiring any external servers or services beyond the Breez infrastructure.

```
n8n Workflow → Breez n8n Node → Breez Spark SDK → Lightning/Bitcoin/Spark Network
```

### Key Features

- **Native SDK Integration**: Direct use of Breez Spark SDK for maximum performance
- **Self-Custodial**: You control your keys via the mnemonic
- **Multi-Network Support**: Lightning, Bitcoin on-chain, and Spark Layer 2
- **Automatic Connection Caching**: SDK connections are cached per workflow execution
- **Comprehensive Error Handling**: Detailed error messages for troubleshooting

## Technical Details

### SDK Connection Management

The node uses an intelligent caching mechanism to reuse SDK connections across multiple operations within the same workflow execution. This improves performance and reduces initialization overhead.

### Storage Requirements

The Breez SDK requires persistent storage for wallet data. Ensure the storage directory:
- Is writable by the n8n process
- Has sufficient space (typically < 100MB)
- Is backed up regularly (contains wallet state)

### Network Selection

- **Testnet**: Use for development and testing with test Bitcoin
- **Mainnet**: Use for production with real Bitcoin

⚠️ **Warning**: Always test thoroughly on testnet before using mainnet!

## Security Considerations

1. **Mnemonic Security**: Your 12-word mnemonic controls your funds. Store it securely!
2. **API Key Protection**: Keep your Breez API key confidential
3. **Storage Directory**: Ensure proper file permissions on the storage directory
4. **Network Isolation**: Consider running n8n in a secure environment
5. **Backup Strategy**: Regularly backup your mnemonic and storage directory

## Compatibility

- **n8n version**: 1.0.0+
- **Node.js version**: 16.0.0+
- **Breez Spark SDK**: 0.3.5-rc1+

## Troubleshooting

### SDK Connection Fails

- Verify your API key is valid
- Check that your mnemonic is exactly 12 words
- Ensure the storage directory is writable
- Check network connectivity

### Payment Failures

- Verify sufficient balance (use Get Balance operation)
- Check that the invoice/address is valid
- For on-chain payments, ensure adequate fees
- For Lightning, check channel capacity

### Storage Issues

- Ensure the storage directory exists and is writable
- Check disk space availability
- Verify file permissions

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/)
- [Breez SDK documentation](https://sdk-doc-spark.breez.technology/)
- [Breez Technology](https://breez.technology)
- [Request Breez API Key](https://breez.technology/request-api-key/)

## Development

To contribute or modify this node:

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode for development
npm run dev

# Lint
npm run lint

# Format
npm run format
```

## Version History

### 0.1.0
- Initial release with native Breez Spark SDK integration
- Support for all core Breez operations:
  - Get Balance
  - Get Node Info
  - Send Payment (Lightning, On-chain, Spark)
  - Create Invoice
  - List Payments
- Multi-network support (Mainnet/Testnet)
- Intelligent SDK connection caching
- Comprehensive error handling

## License

MIT

## Support

For issues related to:
- **The n8n node**: Open an issue in this repository
- **Breez SDK**: Check [Breez SDK documentation](https://sdk-doc-spark.breez.technology/)
- **n8n platform**: Visit [n8n community](https://community.n8n.io/)

## Disclaimer

This is a community-developed integration. Use at your own risk. Always test on testnet before using real funds. The developers are not responsible for any loss of funds.
