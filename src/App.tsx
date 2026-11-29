import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { maxUint256 } from 'viem';
import {
  allowanceStatus,
  EXAMPLE_OWNER,
  EXPLORER,
  formatUsdc,
  readAllowance,
  USDC_ADDRESS,
  validateAddress,
  type AllowanceSnapshot,
} from './arc';

function ExplorerLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children} ↗
    </a>
  );
}

export default function App() {
  const [owner, setOwner] = useState('');
  const [spender, setSpender] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AllowanceSnapshot | null>(null);

  const requestVersion = useRef(0);
  const ownerField = useRef<HTMLInputElement>(null);
  const spenderField = useRef<HTMLInputElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const ownerError = submitted ? validateAddress(owner) : undefined;
  const spenderError = submitted ? validateAddress(spender) : undefined;
  const status = result ? allowanceStatus(result.allowance) : null;

  function clearResult() {
    requestVersion.current += 1;
    setResult(null);
    setError('');
    setLoading(false);
  }

  function useExample() {
    clearResult();
    setSubmitted(false);
    setOwner(EXAMPLE_OWNER);
    setSpender(USDC_ADDRESS);
    ownerField.current?.focus();
  }

  async function checkAllowance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    clearResult();

    if (validateAddress(owner)) {
      ownerField.current?.focus();
      return;
    }

    if (validateAddress(spender)) {
      spenderField.current?.focus();
      return;
    }

    const version = requestVersion.current;
    setLoading(true);

    try {
      const snapshot = await readAllowance(owner, spender);

      if (requestVersion.current !== version) return;

      setResult(snapshot);
      requestAnimationFrame(() => resultHeading.current?.focus());
    } catch (failure) {
      if (requestVersion.current !== version) return;

      const message = failure instanceof Error ? failure.message : '';

      setError(
        message.startsWith('The RPC is') ||
        message.startsWith('Unexpected USDC')
          ? message
          : 'The Arc Testnet request failed. Check your connection and try again.',
      );
    } finally {
      if (requestVersion.current === version) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a href="./" className="wordmark">USDC Allowance Checker</a>
        <span className="network">Arc Testnet</span>
      </header>

      <main>
        <section className="intro">
          <h1>Check a wallet's USDC allowance</h1>
          <p>
            See how much USDC a spender is approved to use
            from a wallet on Arc Testnet.
          </p>
        </section>

        <div className="workspace">
          <section className="input-panel" aria-labelledby="form-title">
            <h2 id="form-title">Check an allowance</h2>

            <form onSubmit={checkAllowance} noValidate>
              <label htmlFor="owner">Wallet address</label>
              <p className="field-hint" id="owner-hint">
                The wallet that owns the USDC.
              </p>
              <input
                id="owner"
                ref={ownerField}
                value={owner}
                onChange={(event) => {
                  clearResult();
                  setOwner(event.target.value);
                }}
                placeholder="0x…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={Boolean(ownerError)}
                aria-describedby={
                  ownerError ? 'owner-hint owner-error' : 'owner-hint'
                }
              />
              {ownerError && (
                <p className="field-error" id="owner-error">
                  {ownerError}
                </p>
              )}

              <label htmlFor="spender">Spender address</label>
              <p className="field-hint" id="spender-hint">
                The address granted permission to spend.
              </p>
              <input
                id="spender"
                ref={spenderField}
                value={spender}
                onChange={(event) => {
                  clearResult();
                  setSpender(event.target.value);
                }}
                placeholder="0x…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={Boolean(spenderError)}
                aria-describedby={
                  spenderError ? 'spender-hint spender-error' : 'spender-hint'
                }
              />
              {spenderError && (
                <p className="field-error" id="spender-error">
                  {spenderError}
                </p>
              )}

              <button type="submit" disabled={loading} className="check-button">
                {loading ? 'Reading Arc Testnet…' : 'Check allowance'}
              </button>

              <button type="button" onClick={useExample} className="example-button">
                Use example addresses
              </button>

              <p className="form-note">
                Checking requires public addresses only.
                No wallet connection or transaction is needed.
              </p>
            </form>
          </section>

          <section
            className="result-panel"
            aria-label="Allowance result"
            aria-busy={loading}
          >
            {loading && (
              <p role="status">
                Reading balance and allowance at the same block…
              </p>
            )}

            {error && <p role="alert" className="request-error">{error}</p>}

            {!loading && !error && !result && (
              <div className="empty-state">
                <h2>Your allowance, in context.</h2>
                <p>Enter a wallet and a spender, then check their USDC allowance.</p>
              </div>
            )}

            {result && status && (
              <div className="result-content">
                <div className="result-top">
                  <h2 ref={resultHeading} tabIndex={-1}>Allowance result</h2>
                  <span className={`status ${status.tone}`}>{status.label}</span>
                </div>

                <div className="allowance-value">
                  <p>Approved amount</p>
                  <strong>
                    {result.allowance === maxUint256
                      ? 'Maximum uint256'
                      : formatUsdc(result.allowance)}
                  </strong>
                  <span> USDC</span>
                </div>

                <p className="status-description">{status.description}</p>

                <div className="balance-row">
                  <span>Wallet balance</span>
                  <strong>{formatUsdc(result.balance)} USDC</strong>
                </div>

                <dl className="snapshot-details">
                  <div>
                    <dt>Wallet</dt>
                    <dd>
                      <ExplorerLink href={`${EXPLORER}/address/${result.owner}`}>
                        {result.owner}
                      </ExplorerLink>
                    </dd>
                  </div>
                  <div>
                    <dt>Spender</dt>
                    <dd>
                      <ExplorerLink href={`${EXPLORER}/address/${result.spender}`}>
                        {result.spender}
                      </ExplorerLink>
                    </dd>
                  </div>
                  <div>
                    <dt>Block</dt>
                    <dd>
                      <ExplorerLink href={`${EXPLORER}/block/${result.blockNumber}`}>
                        {result.blockNumber.toLocaleString('en-US')}
                      </ExplorerLink>
                    </dd>
                  </div>
                  <div>
                    <dt>Block time</dt>
                    <dd>{new Date(result.blockTimestamp).toLocaleString()}</dd>
                  </div>
                  <div>
                    <dt>Checked</dt>
                    <dd>{new Date(result.checkedAt).toLocaleString()}</dd>
                  </div>
                </dl>

                <p className="snapshot-note">
                  This result covers one wallet–spender pair at the displayed block.
                  Check again to refresh. It does not assess the spender's
                  trustworthiness or scan other approvals.
                </p>
              </div>
            )}
          </section>
        </div>

        <section className="explainer">
          <h2>Understanding the result</h2>
          <p>
            An allowance permits a spender to use USDC through transferFrom.
            Balance, fees, and token rules can also affect transfers.
          </p>
          <p>
            Amounts use Arc's USDC ERC-20 interface with 6 decimals.
          </p>
        </section>
      </main>

      <footer>
        <span>Independent developer project · Arc Testnet</span>
        <ExplorerLink href={`${EXPLORER}/address/${USDC_ADDRESS}`}>
          USDC contract
        </ExplorerLink>
      </footer>
    </div>
  );
}
