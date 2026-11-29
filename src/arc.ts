import {
  createPublicClient,
  defineChain,
  erc20Abi,
  fallback,
  formatUnits,
  getAddress,
  http,
  isAddress,
  maxUint256,
  zeroAddress,
  type Address,
} from 'viem';

export const USDC_ADDRESS =
  '0x3600000000000000000000000000000000000000';

export const EXPLORER = 'https://explorer.testnet.arc.io';

export const EXAMPLE_OWNER =
  '0x49f9636fe15883e16d5e356a4ea08c9fe6bc219b';

const DEFAULT_RPC_URLS = [
  'https://rpc.testnet.arc.io',
  'https://rpc.blockdaemon.testnet.arc.io',
];

const chain = defineChain({
  id: 5042002,
  name: 'Arc Testnet',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 18,
  },
  rpcUrls: {
    default: { http: DEFAULT_RPC_URLS },
  },
  blockExplorers: {
    default: {
      name: 'Arc Explorer',
      url: EXPLORER,
    },
  },
  testnet: true,
});

const configuredRpc = import.meta.env.VITE_ARC_RPC_URL?.trim();
const rpcUrls = configuredRpc ? [configuredRpc] : DEFAULT_RPC_URLS;

export const client = createPublicClient({
  chain,
  transport: fallback(
    rpcUrls.map((url) =>
      http(url, {
        timeout: 8_000,
        retryCount: 0,
      }),
    ),
    { retryCount: 1 },
  ),
});

export type AllowanceSnapshot = {
  owner: Address;
  spender: Address;
  balance: bigint;
  allowance: bigint;
  blockNumber: bigint;
  blockTimestamp: number;
  checkedAt: number;
};

export function validateAddress(value: string): string | undefined {
  const address = value.trim();

  if (!isAddress(address)) {
    return 'Enter a valid 0x address with 40 hexadecimal characters.';
  }

  if (address.toLowerCase() === zeroAddress) {
    return 'Enter a non-zero address.';
  }

  return undefined;
}

export function formatUsdc(value: bigint): string {
  const [whole, fraction] = formatUnits(value, 6).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return fraction ? `${grouped}.${fraction}` : grouped;
}

export function allowanceStatus(value: bigint) {
  if (value === 0n) {
    return {
      label: 'No allowance',
      tone: 'neutral',
      description:
        'This spender has no USDC allowance from this wallet at the checked block.',
    };
  }

  if (value === maxUint256) {
    return {
      label: 'Maximum allowance',
      tone: 'warning',
      description:
        'The allowance is the maximum uint256 value. It can cover future USDC deposits until it is changed or revoked.',
    };
  }

  return {
    label: 'Allowance set',
    tone: 'active',
    description:
      'This wallet has granted this spender a finite USDC allowance. The allowance can exceed the current balance.',
  };
}

export async function readAllowance(
  ownerInput: string,
  spenderInput: string,
): Promise<AllowanceSnapshot> {
  if (validateAddress(ownerInput) || validateAddress(spenderInput)) {
    throw new Error('Check both addresses before submitting.');
  }

  const owner = getAddress(ownerInput.trim());
  const spender = getAddress(spenderInput.trim());
  const chainId = await client.getChainId();

  if (chainId !== chain.id) {
    throw new Error(
      'The RPC is connected to a different network. Arc Testnet is required.',
    );
  }

  const block = await client.getBlock({ blockTag: 'latest' });

  const [balance, allowance, decimals] = await Promise.all([
    client.readContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [owner],
      blockNumber: block.number,
    }),
    client.readContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [owner, spender],
      blockNumber: block.number,
    }),
    client.readContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: 'decimals',
      blockNumber: block.number,
    }),
  ]);

  if (decimals !== 6) {
    throw new Error(
      'Unexpected USDC decimals returned by the RPC. The result could not be verified.',
    );
  }

  return {
    owner,
    spender,
    balance,
    allowance,
    blockNumber: block.number,
    blockTimestamp: Number(block.timestamp) * 1000,
    checkedAt: Date.now(),
  };
}
