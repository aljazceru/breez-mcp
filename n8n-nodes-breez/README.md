# n8n-nodes-breez

This is an n8n community node that lets you interact with Breez Lightning wallet in your n8n workflows via the Breez MCP server.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Breez](https://breez.technology) provides Lightning Network functionality through their SDK.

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

Before using this node, you need to have the Breez MCP server running in HTTP mode:

1. Set up the Breez MCP server (see the main project README)
2. Configure it to run in HTTP mode:
   ```bash
   export BREEZ_TRANSPORT_MODE=http
   export BREEZ_HTTP_HOST=0.0.0.0
   export BREEZ_HTTP_PORT=8000
   export BREEZ_HTTP_PATH=/mcp
   ```
3. Start the server:
   ```bash
   python -m src.main
   ```

The server should be accessible at `http://localhost:8000/mcp`

## Credentials

This node requires Breez API credentials. You'll need to configure:

- **MCP Server URL**: The base URL of your running Breez MCP server (e.g., `http://localhost:8000`)
- **MCP Endpoint Path**: The MCP endpoint path (default: `/mcp`)

The credential configuration includes a connection test that verifies the MCP server is running and healthy.

## Operations

This node supports the following operations:

### Get Balance
Get comprehensive wallet balance information including:
- Available balance
- Pending incoming/outgoing amounts
- Maximum payable/receivable amounts
- Total fees paid

### Get Node Info
Retrieve detailed node information including:
- Node ID
- Network (mainnet/testnet)
- Channel count and status
- Balance information
- Sync status
- Capabilities and limits

### Send Payment
Send a Lightning payment using a BOLT11 invoice:
- **Invoice**: The BOLT11 invoice to pay (required)

Returns payment details including status, amount, fees, and payment hash.

### Create Invoice
Generate a BOLT11 Lightning invoice:
- **Amount (Sats)**: Amount in satoshis (required)
- **Description**: Payment description (optional, default: "n8n Payment")

Returns the invoice string, payment hash, and other invoice details.

### List Payments
List recent payment history:
- **Limit**: Number of payments to return (1-100, default: 10)

Returns an array of payment records with full details including type (sent/received), amounts, fees, timestamps, and payment metadata.

## Usage Examples

### Example 1: Check Balance Before Payment

Create a workflow that:
1. Uses "Get Balance" to check available funds
2. Evaluates if balance is sufficient
3. If yes, proceeds to "Send Payment"
4. Sends a notification with the result

### Example 2: Automated Invoice Generation

Create a workflow that:
1. Receives a webhook with amount and description
2. Uses "Create Invoice" to generate a Lightning invoice
3. Returns the invoice to the caller or sends it via email/chat

### Example 3: Payment Monitoring

Create a workflow that:
1. Periodically uses "List Payments" to fetch recent transactions
2. Filters for new payments since last check
3. Sends notifications for new received payments
4. Updates a database or spreadsheet with payment records

### Example 4: Conditional Lightning Payments

Create a workflow that:
1. Monitors a condition (e.g., time of day, external API response)
2. When condition is met, uses "Create Invoice" or "Send Payment"
3. Logs the transaction details

## Architecture

This n8n node communicates with the Breez MCP server via JSON-RPC over HTTP. The MCP server handles all Lightning Network operations using the Breez SDK, while the n8n node provides a user-friendly interface for workflow automation.

```
n8n Workflow → Breez n8n Node → MCP Server (HTTP) → Breez SDK → Lightning Network
```

## Compatibility

- n8n version: 1.0.0+
- Requires Breez MCP server running in HTTP mode

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/)
- [Breez SDK documentation](https://breez.technology)
- [Breez MCP Server](https://github.com/breez/breez-mcp)

## Version History

### 0.1.0
- Initial release
- Support for all basic Breez operations:
  - Get Balance
  - Get Node Info
  - Send Payment
  - Create Invoice
  - List Payments

## License

MIT

## Support

For issues related to the n8n node, please open an issue in the repository.
For issues related to the Breez MCP server or SDK, please refer to the [Breez documentation](https://breez.technology).
