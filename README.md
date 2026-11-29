# Arc USDC Allowance Checker

A read-only React and TypeScript application for checking a wallet's USDC allowance for a specific spender on Arc Testnet.

## Features

- Wallet and spender address validation.
- USDC balance and allowance queried at the same block.
- Zero, finite, and maximum allowance states.
- Exact amounts using bigint arithmetic.
- Block number, block time, and check time.
- Explorer links for the wallet, spender, and block.
- Loading and error states.
- Responsive layout.

## Run

Requires Node.js 22.12 or newer.

    npm ci
    npm run dev -- --port 3000

In Codespaces, open port 3000 from the Ports panel.

## Production build

    npm run build
    npm run preview -- --port 3000

## Usage

1. Enter the owner's wallet address.
2. Enter the spender address.
3. Select Check allowance.

Use example addresses fills a public owner and the USDC contract as spender. Submit the form to read real testnet data.

## Network

- Network: Arc Testnet
- Chain ID: 5042002
- USDC ERC-20 interface: 0x3600000000000000000000000000000000000000
- Token decimals: 6
- Explorer: https://explorer.testnet.arc.io

Default RPC endpoints:

- https://rpc.testnet.arc.io
- https://rpc.blockdaemon.testnet.arc.io

An optional VITE_ARC_RPC_URL in .env replaces the default endpoints. It must support browser requests. VITE_ values are public in the frontend bundle.

## Scope

The app checks one owner-spender pair at the displayed block. It does not scan all approvals or assess a spender's trustworthiness.

An allowance is a permission. Balance, fees, and token rules can also affect transfers.

Arc's native USDC and ERC-20 USDC represent the same balance. This app displays the ERC-20 balance using 6 decimals.

## References

- [Connect to Arc](https://docs.arc.io/arc/references/connect-to-arc)
- [RPC endpoints](https://docs.arc.io/arc/references/rpc-endpoints)
- [USDC on Arc](https://www.arc.io/blog/building-with-usdc-on-arc-one-token-two-interfaces)

Independent learning project for Arc Testnet.
