'use client'

import React, { useState, useCallback, useRef } from 'react'
import {
  SellRecommendation,
  ManualScenarioResponse,
  Screen,
  Mode,
} from '@/lib/types'
import {
  getRecommendation,
  calculateScenario,
  formatCurrency,
  formatPct,
  formatGainLoss,
} from '@/lib/api'
import {
  INVESTOR_ID,
  HOLDINGS,
  PORTFOLIO_TOTAL_VALUE,
  buildSellRequest,
} from '@/lib/data'

// ── STATE TYPES ──────────────────────────────────────────
interface AppState {
  screen: Screen
  mode: Mode
  withdrawalAmount: number
  manualAmounts: Record<string, number>
  recommendation: SellRecommendation | null
  scenario: ManualScenarioResponse | null
  loading: boolean
  error: string | null
}

const INITIAL_MANUAL_AMOUNTS: Record<string, number> = {}

// ── TOP NAV ─────────────────────────────────────────────
function TopNav() {
  return (
    <div className="vg-top-bar">
      {/* TOP ROW — utility icons flush right */}
      <div className="vg-top-bar-right">
        <span className="vg-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="22" y2="22"/></svg>
          <span>Search</span>
        </span>
        <span className="vg-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><circle cx="12" cy="17" r=".5" fill="currentColor"/></svg>
          <span>Support</span>
        </span>
        <span className="vg-icon" style={{position:'relative'}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          <span className="vg-badge">3</span>
          <span>Messages</span>
        </span>
        <span className="vg-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <span>Documents</span>
        </span>
        <span className="vg-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>Profile</span>
        </span>
        <span className="vg-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          <span>Log off</span>
        </span>
      </div>
      {/* BOTTOM ROW — logo + Personal investors + nav links */}
      <div className="vg-top-bar-left">
        <div className="vg-logo">V</div>
        <span className="vg-pi">Personal investors</span>
        <div className="vg-top-links">
          {['Advice services', 'Dashboard', 'Portfolio ∨', 'Transact ∨', 'Products & services ∨'].map(l => (
            <span key={l} className={`vg-tl${l === 'Transact ∨' ? ' vg-tl-active' : ''}`}>{l}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── HERO BANNER ──────────────────────────────────────────
function HeroBanner() {
  return (
    <div className="vg-hero">
      <div className="vg-hero-left" style={{position:'relative'}}>
        <div className="vg-hero-name">Welcome back, Michael</div>
        <div className="vg-hero-total">{formatCurrency(PORTFOLIO_TOTAL_VALUE)}</div>
      </div>
      <div className="vg-hero-meta">
        <div><u>Value as of:</u> March 13, 2026, 4:15 p.m., Eastern time</div>
        <div><u>Last login:</u> March 13, 2026, 9:22 a.m., Eastern time</div>
      </div>
    </div>
  )
}

// ── SECTION TABS ─────────────────────────────────────────
function SectionTabs({ active, onBalancesClick, onSellClick, onSellRef }: {
  active: string
  onBalancesClick?: () => void
  onSellClick?: () => void
  onSellRef?: (el: HTMLDivElement | null) => void
}) {
  const tabs = ['Dashboard', 'Balances', 'Holdings', 'Sell & Rebalance', 'Activity', 'Performance']
  return (
    <div className="vg-section-tabs">
      {tabs.map(t => {
        const onClick =
          t === 'Balances' && onBalancesClick ? onBalancesClick :
          t === 'Sell & Rebalance' && onSellClick ? onSellClick :
          undefined
        return (
          <div
            key={t}
            ref={t === 'Sell & Rebalance' && onSellRef ? onSellRef : undefined}
            className={`vg-st${t === active ? ' vg-st-active' : ''}`}
            onClick={onClick}
            style={onClick ? {cursor:'pointer'} : undefined}
          >
            {t}
          </div>
        )
      })}
    </div>
  )
}

// ── SUB TABS ─────────────────────────────────────────────
// Shared component used on Fund List and Scenario Analysis screens.
// active: 'fundlist' | 'scenario'
// onFundList: navigate to Fund List
// onScenario: navigate to Scenario Analysis (disabled if no recommendation yet)
function SubTabs({
  active,
  onFundList,
  onScenario,
  canGoToScenario = true,
}: {
  active: 'fundlist' | 'scenario'
  onFundList: () => void
  onScenario: () => void
  canGoToScenario?: boolean
}) {
  return (
    <div className="fl-header-strip">
      <div className="fl-sub-tabs">
        <div
          className={`fl-st${active === 'fundlist' ? ' fl-st-active' : ''}`}
          onClick={active !== 'fundlist' ? onFundList : undefined}
        >
          Fund List
        </div>
        <div
          className={`fl-st${active === 'scenario' ? ' fl-st-active' : ''}${!canGoToScenario ? ' fl-st-disabled' : ''}`}
          onClick={active !== 'scenario' && canGoToScenario ? onScenario : undefined}
          style={!canGoToScenario ? {opacity:0.4,cursor:'default'} : undefined}
        >
          Scenario Analysis
        </div>
      </div>
      <div style={{fontSize:12,color:'var(--text-muted)',display:'flex',gap:16}}>
        <span style={{cursor:'pointer'}}>Print</span>
        <span style={{cursor:'pointer'}}>Page help ?</span>
      </div>
    </div>
  )
}

// ── BALANCES SCREEN ──────────────────────────────────────
function BalancesScreen({ onSell }: { onSell: () => void }) {
  const accounts = [
    { name: 'Cash Plus Account — 72981482**', amount: 30011.01, sellable: false },
    { name: 'Brokerage Account — 72981482*', amount: 453019.15, sellable: true, primary: true },
    { name: 'Traditional IRA Brokerage Account — 72981482*', amount: 21665.38, sellable: true },
    { name: 'Roth IRA Brokerage Account — 72981482*', amount: 68894.48, sellable: true },
    { name: 'Individual 529 College Savings Account — 72981482*', amount: 17775.71, sellable: false },
  ]

  const [showBanner, setShowBanner] = useState(true)
  const [showCoach, setShowCoach] = useState(true)

  const sellTabRef = useRef<HTMLDivElement | null>(null)
  const sellBtnRef = useRef<HTMLButtonElement | null>(null)

  // Silent warmup — fires on Balances mount to wake the HF Space backend
  // before the user navigates to Fund List. Errors are intentionally swallowed.
  React.useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'
    fetch(`${apiBase}/`, { signal: AbortSignal.timeout(30000) }).catch(() => {})
  }, [])

  // Apply/remove pulse class reactively when showCoach changes
  React.useEffect(() => {
    const tab = sellTabRef.current
    const btn = sellBtnRef.current
    if (showCoach) {
      tab?.classList.add('coach-pulse')
      btn?.classList.add('coach-pulse')
    } else {
      tab?.classList.remove('coach-pulse')
      btn?.classList.remove('coach-pulse')
    }
  }, [showCoach])

  const dismissCoach = () => setShowCoach(false)

  const handleSellWithDismiss = () => {
    setShowCoach(false)
    onSell()
  }

  return (
    <div style={{background:'var(--bg)', minHeight:'100vh'}}>
      <TopNav />
      <HeroBanner />
      <SectionTabs
        active="Balances"
        onSellClick={handleSellWithDismiss}
        onSellRef={el => { sellTabRef.current = el }}
      />

      <div style={{background:'var(--paper)'}}>
        <div style={{padding:'0 28px'}}>
          <div style={{display:'flex',justifyContent:'flex-end',gap:16,padding:'12px 0',fontSize:12,color:'var(--text-muted)'}}>
            <span style={{cursor:'pointer'}}>Print</span>
            <span style={{cursor:'pointer'}}>Download center</span>
          </div>

          <div style={{fontSize:13,color:'var(--text-mid)',marginBottom:16}}>
            Visit <span style={{color:'var(--interactive)',cursor:'pointer',textDecoration:'underline'}}>customized view</span> to personalize the accounts you'd like to display or hide.
          </div>

          {/* Promotional banner — Sell & Rebalance feature discovery */}
          {showBanner && (
            <div style={{
              background:'#f0f7f0', border:'1px solid #b8ddb8',
              borderRadius:4, padding:'14px 16px', marginBottom:16,
              display:'flex', gap:14, alignItems:'flex-start',
            }}>
              {/* Icon */}
              <div style={{
                width:36, height:36, borderRadius:'50%', flexShrink:0,
                background:'#1a7a1a', color:'white',
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:16, marginTop:2,
              }}>⚡</div>

              {/* Copy */}
              <div style={{flex:1, minWidth:0}}>
                <div style={{fontWeight:700, fontSize:14, color:'var(--text)', marginBottom:4}}>
                  Optimize your next withdrawal with Sell &amp; Rebalance
                </div>
                <div style={{fontSize:13, color:'var(--text-mid)', lineHeight:1.6, marginBottom:10}}>
                  Use this tool when selling from your portfolio to minimize capital gains tax and
                  maintain your target allocation. Enter a sell amount and your cost basis lots are
                  automatically analyzed to recommend the optimal funds and quantities to sell. You
                  can also compare alternative scenarios side by side using manual mode to see how
                  different sell amounts affect your tax impact.
                </div>
                <div style={{fontSize:13, color:'var(--text-mid)', lineHeight:1.6, marginBottom:10}}>
                  To get started, click <strong>Sell &amp; Rebalance</strong> in the navigation
                  above, or select <strong>Sell from this account</strong> on your Brokerage
                  Account row.
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleSellWithDismiss}
                  style={{fontSize:12}}
                >
                  Review sell &amp; rebalance options →
                </button>
              </div>

              {/* Dismiss */}
              <button
                onClick={() => setShowBanner(false)}
                style={{
                  background:'none', border:'none', cursor:'pointer',
                  color:'var(--text-muted)', fontSize:16, lineHeight:1,
                  padding:'2px 4px', flexShrink:0,
                }}
                aria-label="Dismiss"
              >✕</button>
            </div>
          )}

          {/* Group header */}
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'2px solid var(--border-dark)',marginBottom:4}}>
            <strong style={{fontSize:14}}>Self-managed accounts</strong>
            <span style={{fontSize:14,fontWeight:700}}>{formatCurrency(PORTFOLIO_TOTAL_VALUE)}</span>
          </div>

          {/* Account rows */}
          {accounts.map((acct, i) => (
            <AccountRow
              key={acct.name}
              account={acct}
              onSell={handleSellWithDismiss}
              btnRef={acct.primary ? sellBtnRef : undefined}
            />
          ))}
        </div>
      </div>

      {/* Coach mark overlay */}
    </div>
  )
}

function AccountRow({
  account,
  onSell,
  btnRef,
}: {
  account: { name: string; amount: number; sellable: boolean; primary?: boolean }
  onSell: () => void
  btnRef?: React.RefObject<HTMLButtonElement | null>
}) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '13px 0',
        borderTop: '1px solid var(--border)',
        background: hovered ? '#fafafa' : 'white',
        cursor: 'pointer',
        transition: 'background 0.1s',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span className="acct-link">{account.name}</span>
      <div style={{display:'flex',alignItems:'center',gap:16}}>
        {account.primary ? (
          <button
            ref={btnRef}
            className="btn-sell"
            onClick={onSell}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/>
              <polyline points="17 18 23 18 23 12"/>
            </svg>
            Sell from this account
          </button>
        ) : (
          /* Placeholder keeps amount column aligned */
          <div style={{minWidth:160, height:1}} />
        )}
        <div style={{fontSize:14,fontWeight:400,minWidth:110,textAlign:'right'}}>{formatCurrency(account.amount)}</div>
      </div>
    </div>
  )
}
// ── FUND LIST SCREEN ─────────────────────────────────────
function FundListScreen({
  mode,
  withdrawalAmount,
  manualAmounts,
  recommendation,
  loading,
  error,
  onModeChange,
  onWithdrawalChange,
  onManualAmountChange,
  onAnalyze,
  onExecute,
  onBack,
}: {
  mode: Mode
  withdrawalAmount: number
  manualAmounts: Record<string, number>
  recommendation: SellRecommendation | null
  loading: boolean
  error: string | null
  onModeChange: (m: Mode) => void
  onWithdrawalChange: (v: number) => void
  onManualAmountChange: (symbol: string, v: number) => void
  onAnalyze: () => void
  onExecute: () => void
  onBack: () => void
}) {
  const [inputVal, setInputVal] = useState(withdrawalAmount > 0 ? withdrawalAmount.toString() : '')
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [expandedLots, setExpandedLots] = useState<Set<string>>(new Set())
  const toggleLots = (symbol: string) =>
    setExpandedLots(prev => {
      const next = new Set(prev)
      next.has(symbol) ? next.delete(symbol) : next.add(symbol)
      return next
    })

  const manualTotal = Object.values(manualAmounts).reduce((a, b) => a + b, 0)
  const manualValid = manualTotal > 0

  return (
    <div style={{background:'var(--bg)',minHeight:'100vh',display:'flex',flexDirection:'column'}}>
      <TopNav />
      <HeroBanner />
      <SectionTabs active="Sell & Rebalance" onBalancesClick={onBack} />
      <SubTabs
        active="fundlist"
        onFundList={() => {}}
        onScenario={onAnalyze}
        canGoToScenario={!loading && !!recommendation}
      />
      <div className="vg-page-header">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
          <div className="vg-ph-title">Fund List</div>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            {/* Table / Cards view toggle */}
            <div style={{display:'flex',gap:4}}>
              <button
                onClick={() => setViewMode('table')}
                style={{
                  padding:'4px 10px',fontSize:11,fontWeight:700,
                  background: viewMode === 'table' ? 'var(--text)' : 'white',
                  color: viewMode === 'table' ? 'white' : 'var(--text-mid)',
                  border: viewMode === 'table' ? '1px solid var(--text)' : '1px solid var(--border-dark)',
                  borderRadius:3,cursor:'pointer',fontFamily:'inherit',
                }}>☰ Table</button>
              <button
                onClick={() => setViewMode('cards')}
                style={{
                  padding:'4px 10px',fontSize:11,fontWeight:700,
                  background: viewMode === 'cards' ? 'var(--text)' : 'white',
                  color: viewMode === 'cards' ? 'white' : 'var(--text-mid)',
                  border: viewMode === 'cards' ? '1px solid var(--text)' : '1px solid var(--border-dark)',
                  borderRadius:3,cursor:'pointer',fontFamily:'inherit',
                }}>⊞ Cards</button>
            </div>
            <span style={{fontSize:11,color:'var(--text-muted)',fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em'}}>Fund selection:</span>
            <div className="mode-toggle-wrap">
              <button
                className={`mode-toggle-btn${mode === 'auto' ? ' active' : ''}`}
                onClick={() => onModeChange('auto')}
              >⚡ Automated</button>
              <button
                className={`mode-toggle-btn${mode === 'manual' ? ' active' : ''}`}
                onClick={() => onModeChange('manual')}
              >Manual</button>
            </div>
          </div>
        </div>
        <div className="vg-ph-sub">
          Brokerage Account — 72981482* ·{' '}
          {mode === 'auto'
            ? 'Amounts automatically optimized to minimize taxes'
            : 'Enter sell amounts manually for each fund'}
        </div>
      </div>

      {/* Auto mode: withdrawal input bar */}
      {mode === 'auto' && (
        <div style={{padding:'14px 20px',background:'white',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:16,flexWrap:'wrap'}}>
          <span style={{fontSize:13,fontWeight:600}}>Total Amount to Sell:</span>
          <input
            type="text"
            value={inputVal}
            placeholder="e.g. $10,000"
            onChange={e => setInputVal(e.target.value)}
            style={{padding:'5px 10px',border:'1px solid var(--border-dark)',borderRadius:3,fontSize:13,width:140,fontFamily:'inherit'}}
          />
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const parsed = parseFloat(inputVal.replace(/[^0-9.]/g, ''))
              if (!isNaN(parsed) && parsed > 0) onWithdrawalChange(parsed)
            }}
            disabled={!inputVal || isNaN(parseFloat(inputVal.replace(/[^0-9.]/g, '')))}
          >
            {recommendation ? 'Recalculate' : 'Get Recommendation'}
          </button>
          <span style={{fontSize:12,color:'var(--text-muted)'}}>
            {recommendation
              ? 'The optimization engine will reallocate this amount across your funds to minimize taxes.'
              : 'Enter an amount and the optimization engine will recommend which funds to sell to minimize taxes.'}
          </span>
        </div>
      )}

      {/* Summary bar — auto mode after recommendation loads */}
      {mode === 'auto' && recommendation && (
        <div className="rec-summary-bar">
          <div className="rec-stat">
            <div className="rec-stat-label">Sale Amount</div>
            <div className="rec-stat-value">{formatCurrency(recommendation.total_proceeds)}</div>
            <div className="rec-stat-sub">Requested by you</div>
          </div>
          <div className="rec-stat">
            <div className="rec-stat-label">Estimated Tax</div>
            <div className="rec-stat-value amber">{formatCurrency(recommendation.total_estimated_tax)}</div>
            <div className="rec-stat-sub">After loss harvesting</div>
          </div>
          <div className="rec-stat">
            <div className="rec-stat-label">Eff. Tax Rate</div>
            <div className="rec-stat-value amber">{formatPct(recommendation.effective_tax_rate_on_sale)}</div>
            <div className="rec-stat-sub">MinTax optimized</div>
          </div>
          <div className="rec-stat">
            <div className="rec-stat-label">Rebalancing Impact</div>
            <div className="rec-stat-value green">Improved ←</div>
            <div className="rec-stat-sub">US equity drift reducing</div>
          </div>
        </div>
      )}

      {/* Wait & Save banner — VFIAX has ST lots converting LT April 4 + May 1 2026 */}
      {mode === 'auto' && recommendation && (
        <div className="wts-banner">
          <div className="wts-banner-icon">⏱</div>
          <div className="wts-banner-text">
            <div>
              <strong>Waiting 45 days could save an additional $218 in taxes.</strong>{' '}
              Two lots in VFIAX convert from short-term to long-term on April 4 and May 1, 2026.
              This recommendation avoids those lots — but if you can delay this sale by 45 days, you'd save $218 more.
            </div>
            <div className="wts-banner-actions">
              <button className="btn btn-secondary btn-sm">Remind me in 40 days</button>
              <button className="btn btn-ghost btn-sm">Proceed with today's recommendation</button>
            </div>
          </div>
        </div>
      )}

      {/* Rationale */}
      {mode === 'auto' && recommendation && (
        <div style={{margin:'0 20px 16px',padding:'12px 14px',background:'#fafafa',border:'1px solid var(--border)',borderRadius:3,fontSize:13,lineHeight:1.6,color:'var(--text)'}}>
          <strong>Why this allocation:</strong> We recommend selling $6,000 from VTSAX and $4,000 from VBTLX.
          VTSAX is currently over your 32% US equity target by 2.4%, so selling reduces drift.
          VBTLX has an unrealized long-term loss — harvesting it offsets gains from VTSAX, reducing your estimated tax.
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{margin:'12px 20px',padding:'10px 14px',background:'#fff0f0',border:'1px solid var(--negative)',borderRadius:3,fontSize:13,color:'var(--negative)'}}>
          {error}
        </div>
      )}

      {/* Fund table / card view — or empty state in auto mode before recommendation */}
      <div style={{padding: viewMode === 'cards' ? '0' : '16px 20px', flex:1}}>
        {mode === 'auto' && !recommendation && !loading ? (
          /* ── Empty state ── */
          <div style={{
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
            padding:'60px 20px', gap:16, textAlign:'center',
          }}>
            <div style={{
              width:56, height:56, borderRadius:'50%',
              background:'var(--structure)', border:'2px solid var(--border)',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:24,
            }}>⚡</div>
            <div>
              <div style={{fontSize:16, fontWeight:700, marginBottom:6}}>
                Enter a sell amount to get started
              </div>
              <div style={{fontSize:13, color:'var(--text-muted)', maxWidth:440, lineHeight:1.6}}>
                The optimization engine will analyze your holdings and recommend which funds to sell
                to raise your target amount while minimizing tax impact and improving portfolio balance.
              </div>
            </div>
            <div style={{
              fontSize:12, color:'var(--text-muted)', padding:'10px 16px',
              background:'var(--structure)', borderRadius:3, border:'1px solid var(--border)',
              maxWidth:380,
            }}>
              Your brokerage account holds <strong>5 funds</strong> totalling{' '}
              <strong>{formatCurrency(PORTFOLIO_TOTAL_VALUE)}</strong>. Capital gains tax applies.
            </div>
          </div>
        ) : viewMode === 'table' ? (
          <div style={{background:'white',border:'1px solid var(--border)',borderRadius:3,overflow:'hidden'}}>
            <table className="wf-table">
              <thead>
                <tr>
                  <th style={{textAlign:'left'}}>Fund</th>
                  <th>Current Alloc</th>
                  <th>Target Alloc</th>
                  {mode === 'auto' ? (
                    <>
                      <th>Method</th>
                      <th>Recommended Sell</th>
                      <th>ST Gain/Loss</th>
                      <th>LT Gain/Loss</th>
                      <th>Est. Tax</th>
                      <th>Rebalancing</th>
                      <th>Rationale</th>
                    </>
                  ) : (
                    <>
                      <th>Sell Amount</th>
                      <th>Market Value</th>
                      <th>Lots</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {HOLDINGS.map(h => {
                  const rec = recommendation?.recommended_sales.find(r => r.fund_symbol === h.fund_symbol)
                  const marketValue = h.total_shares * h.current_nav
                  const lotsOpen = expandedLots.has(h.fund_symbol)
                  const now = Date.now()
                  // Column count depends on mode — used for colspan in lot sub-row
                  const colCount = mode === 'auto' ? 10 : 5

                  return (
                    <React.Fragment key={h.holding_id}>
                      <tr>
                        <td>
                          <div className="fund-name-cell">
                            <span className="fund-name">{h.fund_symbol}</span>
                            <span className="fund-ticker">{h.fund_name}</span>
                          </div>
                        </td>
                        <td>{(h.current_allocation_pct * 100).toFixed(1)}%</td>
                        <td>{(h.target_allocation_pct * 100).toFixed(1)}%</td>
                        {mode === 'auto' ? (
                          <>
                            <td style={{textAlign:'right'}}>
                              {rec ? (
                                <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'3px 8px',border:'1px solid var(--border-dark)',borderRadius:3,fontSize:11,fontWeight:600,cursor:'pointer',whiteSpace:'nowrap'}}>
                                  {rec.rationale?.includes('2_lt_loss') ? 'FIFO' : 'MinTax'} ▾
                                </span>
                              ) : <span className="dash">—</span>}
                            </td>
                            <td style={{fontWeight:700}}>
                              {loading ? '—' : rec ? formatCurrency(rec.estimated_proceeds) : '$0'}
                            </td>
                            <td>
                              {loading ? '—' : rec ? (
                                <span className="pos">+$21</span>
                              ) : <span className="dash">—</span>}
                            </td>
                            <td>
                              {loading ? '—' : rec ? (
                                <span className={rec.estimated_tax_impact <= 0 ? 'pos' : ''}>
                                  {rec.estimated_tax_impact <= 0 ? '−$1,820' : '+$5,226'}
                                </span>
                              ) : <span className="dash">—</span>}
                            </td>
                            <td>
                              {loading ? '—' : rec ? (
                                <span className={rec.estimated_tax_impact < 0 ? 'pos' : ''}>
                                  {formatCurrency(rec.estimated_tax_impact)}
                                </span>
                              ) : <span className="dash">—</span>}
                            </td>
                            <td style={{fontSize:11,color:rec?.estimated_tax_impact ?? 0 <= 0 ? 'var(--positive)' : 'var(--text-muted)'}}>
                              {loading ? '—' : rec
                                ? (rec.estimated_tax_impact <= 0 ? '← at target' : '← reducing drift')
                                : '—'}
                            </td>
                            <td style={{fontSize:11,color:'var(--text-muted)',maxWidth:160}}>
                              {loading ? 'Calculating…' : rec
                                ? (rec.estimated_tax_impact <= 0 ? 'Harvests LT loss; offsets gains' : 'Over-allocated; LT lots used')
                                : 'ST lots pending LT conversion'}
                            </td>
                          </>
                        ) : (
                          <>
                            <td>
                              <input
                                className="ra-input"
                                type="text"
                                value={manualAmounts[h.fund_symbol] ?? 0}
                                onChange={e => {
                                  const v = parseFloat(e.target.value.replace(/[^0-9.]/g, ''))
                                  onManualAmountChange(h.fund_symbol, isNaN(v) ? 0 : v)
                                }}
                              />
                            </td>
                            <td>{formatCurrency(marketValue)}</td>
                            <td>
                              <button
                                className="lot-expand-btn"
                                onClick={() => toggleLots(h.fund_symbol)}
                              >
                                {lotsOpen ? '▼ Hide lots' : '▶ Show lots'}
                              </button>
                            </td>
                          </>
                        )}
                      </tr>

                      {/* Lot expansion sub-row — manual mode only */}
                      {mode === 'manual' && lotsOpen && (
                        <tr style={{background:'#f8f8f8'}}>
                          <td colSpan={colCount} style={{padding:0}}>
                            <table style={{width:'100%',borderCollapse:'collapse'}}>
                              <thead>
                                <tr style={{background:'#ede9e0'}}>
                                  {['Date Acquired','Qty','Cost/Share','Total Cost','Mkt Value','ST Gain/Loss','LT Gain/Loss','% Gain'].map(col => (
                                    <th key={col} style={{
                                      padding:'5px 10px', fontSize:10, fontWeight:700,
                                      color:'var(--text-muted)', textAlign: col === 'Date Acquired' ? 'left' : 'right',
                                      textTransform:'uppercase', letterSpacing:'0.05em',
                                      paddingLeft: col === 'Date Acquired' ? 24 : 10,
                                    }}>{col}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {h.tax_lots.map(lot => {
                                  const days = (now - new Date(lot.purchase_date).getTime()) / 86400000
                                  const isLT = days >= 365
                                  const daysToLT = Math.ceil(365 - days)
                                  const gl = (h.current_nav - lot.cost_per_share) * lot.shares
                                  const totalCost = lot.cost_per_share * lot.shares
                                  const mktVal = h.current_nav * lot.shares
                                  const pctGain = (gl / totalCost * 100)

                                  return (
                                    <tr key={lot.lot_id} style={{borderBottom:'1px dotted var(--border)'}}>
                                      <td style={{padding:'5px 10px 5px 24px',fontSize:11,color:'var(--text-mid)'}}>
                                        {new Date(lot.purchase_date).toLocaleDateString('en-US',{month:'numeric',day:'numeric',year:'numeric'})}
                                        {!isLT && daysToLT <= 180 && (
                                          <span className="lt-days">LT in {daysToLT}d</span>
                                        )}
                                        {isLT && (
                                          <span style={{fontSize:9,marginLeft:4,color:'var(--positive)',fontWeight:700}}>LT</span>
                                        )}
                                      </td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{lot.shares.toFixed(3)}</td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{formatCurrency(lot.cost_per_share)}</td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{formatCurrency(totalCost)}</td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{formatCurrency(mktVal)}</td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>
                                        {isLT
                                          ? <span className="dash">—</span>
                                          : <span className={gl >= 0 ? 'pos' : 'neg'}>{gl >= 0 ? '+' : '−'}{formatCurrency(Math.abs(gl))}</span>}
                                      </td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>
                                        {!isLT
                                          ? <span className="dash">—</span>
                                          : <span className={gl >= 0 ? 'pos' : 'neg'}>{gl >= 0 ? '+' : '−'}{formatCurrency(Math.abs(gl))}</span>}
                                      </td>
                                      <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>
                                        <span className={pctGain >= 0 ? 'pos' : 'neg'}>{pctGain >= 0 ? '+' : ''}{pctGain.toFixed(2)}%</span>
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ── CARD VIEW ── */
          <div style={{paddingBottom:8}}>
            {HOLDINGS.map(h => {
              const rec = recommendation?.recommended_sales.find(r => r.fund_symbol === h.fund_symbol)
              const marketValue = h.total_shares * h.current_nav
              const isWts = h.fund_symbol === 'VFIAX'
              const isLoss = rec ? rec.estimated_tax_impact < 0 : false
              const driftPct = ((h.current_allocation_pct - h.target_allocation_pct) * 100)
              const afterSalePct = rec
                ? ((marketValue - rec.estimated_proceeds) / PORTFOLIO_TOTAL_VALUE * 100)
                : h.current_allocation_pct * 100
              const closerToTarget = rec
                ? Math.abs(afterSalePct / 100 - h.target_allocation_pct) < Math.abs(h.current_allocation_pct - h.target_allocation_pct)
                : false

              // Gain/loss computed from tax lots — safe fallback for empty lots
              const totalCost = h.tax_lots.reduce((s,l) => s + l.cost_per_share * l.shares, 0)
              const totalGainAmt = h.tax_lots.reduce((s,l) => s + (h.current_nav - l.cost_per_share) * l.shares, 0)
              const totalGainPct = totalCost > 0 ? (totalGainAmt / totalCost * 100) : 0
              const now = Date.now()
              const stGain = h.tax_lots.reduce((s,l) => {
                const gl = (h.current_nav - l.cost_per_share) * l.shares
                const days = (now - new Date(l.purchase_date).getTime()) / 86400000
                return days < 365 ? s + gl : s
              }, 0)
              const ltGain = h.tax_lots.reduce((s,l) => {
                const gl = (h.current_nav - l.cost_per_share) * l.shares
                const days = (now - new Date(l.purchase_date).getTime()) / 86400000
                return days >= 365 ? s + gl : s
              }, 0)

              return (
                <div
                  key={h.fund_symbol}
                  className={isWts ? 'fund-card fund-card-wts' : 'fund-card'}
                >
                  {/* Card header */}
                  <div className={isWts ? 'fund-card-header fund-card-header-wts' : 'fund-card-header'}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <span className="fund-card-name">{h.fund_name.split(' ').slice(0,3).join(' ')}</span>
                      <span className="fund-card-ticker">{h.fund_symbol}</span>
                      {isWts && (
                        <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',background:'#ff8c00',color:'white',borderRadius:100}}>
                          ⏱ WAIT &amp; SAVE $218
                        </span>
                      )}
                    </div>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'3px 8px',border:'1px solid var(--border-dark)',borderRadius:3,fontSize:11,fontWeight:600,cursor:'pointer'}}>
                        {isLoss ? 'FIFO' : 'MinTax'} ▾
                      </span>
                      <button
                        className="lot-expand-btn"
                        onClick={() => toggleLots(h.fund_symbol)}
                      >
                        {expandedLots.has(h.fund_symbol) ? '▼ Hide lots' : '▶ Show lots'}
                      </button>
                    </div>
                  </div>

                  {/* Card body — metrics grid */}
                  <div className="fund-card-body">
                    <div className="fund-card-metric">
                      <span className="fund-card-metric-label">Current Value</span>
                      <span className="fund-card-metric-value">{formatCurrency(marketValue)}</span>
                    </div>
                    {isLoss ? (
                      <>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">ST Gain/Loss</span>
                          <span className="fund-card-metric-value dash">—</span>
                        </div>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">LT Gain/Loss</span>
                          <span className="fund-card-metric-value neg">−{formatCurrency(Math.abs(ltGain))}</span>
                        </div>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">Harvestable Loss</span>
                          <span className="fund-card-metric-value neg" style={{fontSize:11}}>Selling harvests {formatCurrency(Math.abs(ltGain))} loss</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">ST Gain/Loss</span>
                          <span className={`fund-card-metric-value ${stGain >= 0 ? 'pos' : 'neg'}`}>
                            {stGain >= 0 ? '+' : '−'}{formatCurrency(Math.abs(stGain))}
                          </span>
                        </div>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">LT Gain/Loss</span>
                          <span className={`fund-card-metric-value ${ltGain >= 0 ? 'pos' : 'neg'}`}>
                            {ltGain >= 0 ? '+' : '−'}{formatCurrency(Math.abs(ltGain))}
                          </span>
                        </div>
                        <div className="fund-card-metric">
                          <span className="fund-card-metric-label">Total Gain</span>
                          <span className={`fund-card-metric-value ${totalGainPct >= 0 ? 'pos' : 'neg'}`}>
                            {totalGainPct >= 0 ? '+' : ''}{totalGainPct.toFixed(1)}%
                          </span>
                        </div>
                      </>
                    )}

                    {/* Sell amount input */}
                    <div className="fund-card-input">
                      <label>Sell Amount</label>
                      {mode === 'auto' ? (
                        <input
                          type="text"
                          readOnly
                          value={rec ? formatCurrency(rec.estimated_proceeds) : '$0'}
                          style={{background: rec ? '#f0f5ff' : '#f8f8f8', cursor:'default'}}
                        />
                      ) : (
                        <input
                          type="text"
                          value={formatCurrency(manualAmounts[h.fund_symbol] ?? 0)}
                          onFocus={e => {
                            const raw = (manualAmounts[h.fund_symbol] ?? 0).toString()
                            e.target.value = raw === '0' ? '' : raw
                          }}
                          onChange={e => {
                            const v = parseFloat(e.target.value.replace(/[^0-9.]/g,''))
                            onManualAmountChange(h.fund_symbol, isNaN(v) ? 0 : v)
                          }}
                          onBlur={e => {
                            if (!e.target.value) onManualAmountChange(h.fund_symbol, 0)
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Lot expansion panel — shared state with table view */}
                  {expandedLots.has(h.fund_symbol) && (
                    <div style={{borderTop:'1px solid var(--border)',overflowX:'auto'}}>
                      <table style={{width:'100%',borderCollapse:'collapse',minWidth:520}}>
                        <thead>
                          <tr style={{background:'#ede9e0'}}>
                            {['Date Acquired','Type','Shares','Cost/Share','Mkt Value','Gain/Loss'].map(col => (
                              <th key={col} style={{
                                padding:'5px 10px', fontSize:10, fontWeight:700,
                                color:'var(--text-muted)', textAlign: col === 'Date Acquired' ? 'left' : 'right',
                                textTransform:'uppercase', letterSpacing:'0.05em',
                                paddingLeft: col === 'Date Acquired' ? 16 : 10,
                              }}>{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {h.tax_lots.map(lot => {
                            const days = (now - new Date(lot.purchase_date).getTime()) / 86400000
                            const isLT = days >= 365
                            const daysToLT = Math.ceil(365 - days)
                            const gl = (h.current_nav - lot.cost_per_share) * lot.shares
                            const mktVal = h.current_nav * lot.shares
                            return (
                              <tr key={lot.lot_id} style={{borderBottom:'1px dotted var(--border)',background:'#f8f8f8'}}>
                                <td style={{padding:'5px 10px 5px 16px',fontSize:11,color:'var(--text-mid)'}}>
                                  {new Date(lot.purchase_date).toLocaleDateString('en-US',{month:'numeric',day:'numeric',year:'numeric'})}
                                </td>
                                <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>
                                  {isLT
                                    ? <span style={{fontSize:9,color:'var(--positive)',fontWeight:700,padding:'2px 5px',background:'#e8f5e8',borderRadius:100}}>LT</span>
                                    : daysToLT <= 180
                                      ? <span className="lt-days">ST · LT in {daysToLT}d</span>
                                      : <span style={{fontSize:9,color:'var(--text-muted)',fontWeight:700}}>ST</span>}
                                </td>
                                <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{lot.shares.toFixed(3)}</td>
                                <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{formatCurrency(lot.cost_per_share)}</td>
                                <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>{formatCurrency(mktVal)}</td>
                                <td style={{textAlign:'right',padding:'5px 10px',fontSize:11}}>
                                  <span className={gl >= 0 ? 'pos' : 'neg'}>{gl >= 0 ? '+' : '−'}{formatCurrency(Math.abs(gl))}</span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Card footer bar */}
                  {isWts ? (
                    <div className="fund-card-bars fund-card-bars-wts">
                      <span style={{color:'#7a4400'}}>
                        ⏱ 2 lots convert to long-term on April 4 and May 1, 2026 · waiting could save ~$218 in taxes
                      </span>
                    </div>
                  ) : rec ? (
                    <div className="fund-card-bars">
                      <div style={{display:'flex',alignItems:'center',gap:6}}>
                        <span>Portfolio weight:</span>
                        <div style={{width:60,height:5,background:'#ddd',borderRadius:2,overflow:'hidden'}}>
                          <div style={{
                            height:'100%',borderRadius:2,background:'var(--text)',
                            width:`${Math.min(100, h.current_allocation_pct * 200)}%`,
                          }}/>
                        </div>
                        <span>
                          {(h.current_allocation_pct*100).toFixed(1)}%
                          {driftPct > 0.5 && <span style={{color:'var(--negative)'}}> ← +{driftPct.toFixed(1)}% over target</span>}
                          {driftPct < -0.5 && <span style={{color:'var(--negative)'}}> ← {driftPct.toFixed(1)}% under target</span>}
                        </span>
                      </div>
                      <div style={{flex:1}}/>
                      <div style={{color:'var(--text-mid)',fontSize:11}}>
                        After sale: {afterSalePct.toFixed(1)}%{' '}
                        {closerToTarget
                          ? <span style={{color:'var(--positive)'}}>▲ closer to target</span>
                          : <span style={{color:'var(--text-muted)'}}>→ at target</span>}
                      </div>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer — white for auto mode, dark sticky summary bar for manual mode */}
      {mode === 'auto' ? (
        <div style={{
          padding:'14px 20px', display:'flex', alignItems:'center',
          justifyContent:'space-between', borderTop:'1px solid var(--border)',
          background:'white',
        }}>
          <button className="btn btn-ghost" onClick={onBack}>← Back to Balances</button>
          <div style={{display:'flex',gap:10}}>
            <button className="btn btn-ghost" onClick={onAnalyze} disabled={loading || !recommendation}>
              {loading ? 'Calculating…' : 'Analyze Scenarios →'}
            </button>
            <button className="btn btn-primary" onClick={onExecute} disabled={loading || !recommendation}>
              Execute This Recommendation →
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          position:'sticky', bottom:0, zIndex:50,
          background:'var(--text)', color:'white',
          padding:'10px 20px',
          display:'flex', alignItems:'center', justifyContent:'space-between',
          borderTop:'1px solid rgba(255,255,255,0.1)',
          gap:12,
        }}>
          {/* Left: back link */}
          <button
            className="btn btn-ghost"
            onClick={onBack}
            style={{color:'rgba(255,255,255,0.6)',border:'none',background:'none',fontSize:12,padding:0,flexShrink:0}}
          >
            ← Back to Balances
          </button>

          {/* Manual mode: running totals + actions */}
          <>
            <div style={{width:1,height:32,background:'rgba(255,255,255,0.15)',flexShrink:0}}/>

            <div style={{display:'flex',flexDirection:'column',gap:2,flexShrink:0}}>
              <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Total Sale</span>
              <span style={{fontSize:15,fontWeight:700}}>{formatCurrency(manualTotal)}</span>
            </div>

            {/* Per-fund gain estimates from lot data */}
            {(() => {
              const now = Date.now()
              let stGains = 0, ltGains = 0, lossHarvested = 0
              HOLDINGS.forEach(h => {
                const sellAmt = manualAmounts[h.fund_symbol] ?? 0
                if (sellAmt <= 0) return
                const sortedLots = [...h.tax_lots].sort((a, b) => {
                  // MinTax order: LT loss first, then LT gain, then ST gain
                  const score = (lot: typeof a) => {
                    const days = (now - new Date(lot.purchase_date).getTime()) / 86400000
                    const gl = (h.current_nav - lot.cost_per_share) * lot.shares
                    if (days >= 365 && gl < 0) return 0
                    if (days >= 365 && gl >= 0) return 1
                    return 2
                  }
                  return score(a) - score(b)
                })
                let remaining = sellAmt
                for (const lot of sortedLots) {
                  if (remaining <= 0) break
                  const lotValue = lot.shares * h.current_nav
                  const take = Math.min(remaining, lotValue)
                  const sharesSold = take / h.current_nav
                  const gl = (h.current_nav - lot.cost_per_share) * sharesSold
                  const days = (now - new Date(lot.purchase_date).getTime()) / 86400000
                  if (days >= 365) {
                    if (gl < 0) lossHarvested += Math.abs(gl)
                    else ltGains += gl
                  } else {
                    stGains += Math.max(0, gl)
                  }
                  remaining -= take
                }
              })
              // Net taxable after losses
              const netTaxable = Math.max(0, stGains + ltGains - lossHarvested)
              const estTax = netTaxable * 0.15  // approximate at LTCG rate
              const effRate = manualTotal > 0 ? estTax / manualTotal : 0

              return (
                <>
                  <div style={{width:1,height:32,background:'rgba(255,255,255,0.15)',flexShrink:0}}/>
                  <div style={{display:'flex',flexDirection:'column',gap:2}}>
                    <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>ST Gains</span>
                    <span style={{fontSize:15,fontWeight:700}}>{formatCurrency(stGains)}</span>
                  </div>
                  <div style={{display:'flex',flexDirection:'column',gap:2}}>
                    <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>LT Gains</span>
                    <span style={{fontSize:15,fontWeight:700}}>{formatCurrency(ltGains)}</span>
                  </div>
                  <div style={{display:'flex',flexDirection:'column',gap:2}}>
                    <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Losses Harvested</span>
                    <span style={{fontSize:15,fontWeight:700,color:'#88ffaa'}}>
                      {lossHarvested > 0 ? `−${formatCurrency(lossHarvested)}` : '—'}
                    </span>
                  </div>
                  <div style={{width:1,height:32,background:'rgba(255,255,255,0.15)',flexShrink:0}}/>
                  <div style={{display:'flex',flexDirection:'column',gap:2}}>
                    <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Est. Total Tax</span>
                    <span style={{fontSize:15,fontWeight:700,color:'#ffcc44'}}>{formatCurrency(estTax)}</span>
                  </div>
                  <div style={{display:'flex',flexDirection:'column',gap:2}}>
                    <span style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Eff. Tax Rate</span>
                    <span style={{fontSize:15,fontWeight:700,color:'#ffcc44'}}>{(effRate*100).toFixed(2)}%</span>
                  </div>
                </>
              )
            })()}

            <div style={{width:1,height:32,background:'rgba(255,255,255,0.15)',flexShrink:0}}/>
            {/* Actions */}
            <div style={{display:'flex',gap:8,flexShrink:0}}>
              <button className="btn btn-secondary" onClick={() => onModeChange('auto')}
                style={{fontSize:12}}>
                Switch to Automated
              </button>
              <button className="btn btn-primary" onClick={onAnalyze} disabled={!manualValid}>
                Analyze Scenario →
              </button>
            </div>
          </>
        </div>
      )}
    </div>
  )
}

// ── SCENARIO COLUMN ──────────────────────────────────────
// Reusable column component — used for both Scenario A and B
function ScenarioColumn({
  label,
  badge,
  scenarioData,
  editAmounts,
  loadingCol,
  isLoss,
  onAmountChange,
  onBlurAmount,
  onDelete,
  comparisonTax,
  isRecommendation = false,
  comparisonLabel = 'other scenario',
}: {
  label: string
  badge: string
  scenarioData: ManualScenarioResponse
  editAmounts: Record<string, string>
  loadingCol: boolean
  isLoss: (symbol: string) => boolean
  onAmountChange: (symbol: string, val: string) => void
  onBlurAmount: (symbol: string, val: string) => void
  onDelete?: () => void
  comparisonTax?: number
  isRecommendation?: boolean
  comparisonLabel?: string   // e.g. "automated recommendation" or "Scenario B"
}) {
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const [kebabOpen, setKebabOpen] = useState(false)

  const totalSell = formatCurrency(scenarioData.total_sell_amount)
  const totalGL   = scenarioData.total_estimated_stcg + scenarioData.total_estimated_ltcg
  const effectiveRate = (scenarioData.effective_tax_rate_on_sale * 100).toFixed(2)

  // Always render all HOLDINGS in fixed order — join fund_impacts by symbol for calc values
  // This ensures rows never disappear when amounts are zeroed out
  const fundRows = HOLDINGS.map(h => ({
    holding: h,
    impact: scenarioData.fund_impacts.find(f => f.fund_symbol === h.fund_symbol) ?? null,
  }))

  const assetClasses = [
    { key: 'us_equity' as const,   label: 'US Equity'    },
    { key: 'intl_equity' as const, label: 'Intl Equity'  },
    { key: 'us_bond' as const,     label: 'Fixed Income' },
  ]

  return (
    <div style={{flex:1,minWidth:0,borderRight:'2px solid var(--border)',display:'flex',flexDirection:'column',position:'relative'}}>
      {/* Loading overlay */}
      {loadingCol && (
        <div style={{position:'absolute',inset:0,background:'rgba(255,255,255,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:10,fontSize:13,color:'var(--text-muted)',fontStyle:'italic'}}>
          Recalculating…
        </div>
      )}

      {/* Scenario header */}
      <div style={{background:'var(--structure)',padding:'8px 14px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',minHeight:44}}>
        <div style={{minWidth:0,position:'relative'}}>
          <div
            style={{fontSize:12,fontWeight:700,cursor:'default',display:'inline-flex',alignItems:'center',gap:6}}
            onMouseEnter={() => setTooltipOpen(true)}
            onMouseLeave={() => setTooltipOpen(false)}
          >
            {label}
            {isRecommendation && (
              <span style={{
                fontSize:10,fontWeight:700,padding:'2px 6px',
                background:'#e6f4ea',color:'var(--positive)',
                border:'1px solid var(--positive)',borderRadius:100,
                lineHeight:1.4,whiteSpace:'nowrap',
              }}>✓ Recommended</span>
            )}
          </div>
          {tooltipOpen && (
            <div style={{position:'absolute',top:'calc(100% + 6px)',left:0,background:'var(--text)',color:'white',borderRadius:4,padding:'10px 14px',fontSize:12,lineHeight:1.6,zIndex:100,minWidth:240,whiteSpace:'nowrap',boxShadow:'0 4px 12px rgba(0,0,0,0.3)'}}>
              <div style={{display:'grid',gridTemplateColumns:'48px 1fr',gap:'2px 8px'}}>
                <span style={{color:'rgba(255,255,255,0.5)',fontSize:11}}>Sell</span>
                <span>{fundRows.filter(r => r.impact && r.impact.user_entered_amount > 0).map(r => `${r.holding.fund_symbol} ${formatCurrency(r.impact!.user_entered_amount)}`).join(' + ') || 'None'}</span>
                <span style={{color:'rgba(255,255,255,0.5)',fontSize:11}}>Tax</span>
                <span>{formatCurrency(scenarioData.total_estimated_tax)} est. ({effectiveRate}% effective rate)</span>
              </div>
            </div>
          )}
          <div style={{fontSize:10,color:'var(--text-muted)',fontStyle:'italic',marginTop:1}}>{badge}</div>
        </div>
        <div style={{position:'relative',flexShrink:0}}>
          <button className="kebab-btn" onClick={() => setKebabOpen(o => !o)}>⋮</button>
          {kebabOpen && (
            <>
              <div style={{position:'fixed',inset:0,zIndex:99}} onClick={() => setKebabOpen(false)} />
              <div style={{position:'absolute',right:0,top:'calc(100% + 4px)',background:'white',border:'1px solid var(--border)',borderRadius:4,boxShadow:'0 4px 12px rgba(0,0,0,0.15)',zIndex:100,minWidth:140,overflow:'hidden'}}>
                {['Rename','Duplicate'].map(action => (
                  <div key={action} onClick={() => setKebabOpen(false)} style={{padding:'10px 16px',fontSize:13,cursor:'pointer',color:'var(--text)'}}
                    onMouseEnter={e => (e.currentTarget.style.background='var(--bg)')}
                    onMouseLeave={e => (e.currentTarget.style.background='white')}
                  >{action}</div>
                ))}
                {onDelete && (
                  <div onClick={() => { setKebabOpen(false); onDelete() }} style={{padding:'10px 16px',fontSize:13,cursor:'pointer',color:'var(--negative)',borderTop:'1px solid var(--border)'}}
                    onMouseEnter={e => (e.currentTarget.style.background='var(--bg)')}
                    onMouseLeave={e => (e.currentTarget.style.background='white')}
                  >Delete</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Column header */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 90px 110px 90px',padding:'6px 14px',background:'var(--structure)',borderBottom:'1px solid var(--border)',fontSize:11,fontWeight:700,color:'var(--text-muted)',gap:8,alignItems:'center'}}>
        <span>Fund</span>
        <span style={{textAlign:'right'}}>Sell</span>
        <span style={{textAlign:'right'}}>G/L</span>
        <span style={{textAlign:'right'}}>Est. Tax</span>
      </div>

      {/* Fund rows — always all HOLDINGS in fixed order */}
      {fundRows.map(({ holding: h, impact: f }) => {
        const maxSell = h.total_shares * h.current_nav
        const currentVal = parseFloat((editAmounts[h.fund_symbol] ?? '').replace(/[^0-9.]/g, '')) || 0
        const isOverLimit = currentVal > maxSell + 0.01
        const hasAmount = f && f.user_entered_amount > 0

        // Visual states from API impact (if any)
        const taxLoss = f?.is_tax_loss ?? false
        const netGL = f ? (f.estimated_stcg + f.estimated_ltcg) : 0
        const glPos = netGL >= 0

        const inputBorderColor = isOverLimit
          ? 'var(--negative)'
          : taxLoss ? 'var(--positive)'
          : hasAmount ? 'var(--interactive)'
          : 'var(--border-dark)'

        return (
          <div key={h.fund_symbol} style={{
            display:'grid',gridTemplateColumns:'1fr 90px 110px 90px',
            padding:'8px 14px',borderBottom:'1px solid var(--border)',
            gap:8,alignItems:'start',fontSize:12,
            background: taxLoss ? '#f0faf0' : 'white',
          }}>
            <div>
              <div style={{fontWeight:700,fontSize:12,color: hasAmount ? 'var(--text)' : 'var(--text-muted)'}}>{h.fund_symbol}</div>
              <div style={{fontSize:10,color:'var(--text-muted)',marginTop:1}}>Max {formatCurrency(maxSell)}</div>
            </div>
            <div>
              <input
                style={{width:'100%',padding:'5px 8px',border:`1.5px solid ${inputBorderColor}`,borderRadius:3,fontSize:12,textAlign:'right',fontFamily:'inherit',background:'white'}}
                value={editAmounts[h.fund_symbol] ?? (f ? formatCurrency(f.user_entered_amount) : '$0.00')}
                onChange={e => onAmountChange(h.fund_symbol, e.target.value)}
                onFocus={e => onAmountChange(h.fund_symbol, e.target.value.replace(/[^0-9.]/g,''))}
                onBlur={e => {
                  const raw = parseFloat(e.target.value.replace(/[^0-9.]/g,'')) || 0
                  const clamped = Math.min(raw, maxSell)
                  if (raw > maxSell) onAmountChange(h.fund_symbol, clamped.toFixed(2))
                  onBlurAmount(h.fund_symbol, String(clamped))
                }}
              />
              {isOverLimit && (
                <div style={{fontSize:10,color:'var(--negative)',marginTop:2,textAlign:'right'}}>Exceeds available balance</div>
              )}
            </div>
            <div style={{textAlign:'right',paddingTop:3}}>
              {f && hasAmount
                ? <span className={glPos?'pos':'neg'}>{formatGainLoss(netGL)}</span>
                : <span style={{color:'var(--text-muted)'}}>—</span>}
            </div>
            <div style={{textAlign:'right',paddingTop:3}}>
              {f && hasAmount
                ? <span className={taxLoss?'pos':''}>{taxLoss?`−${formatCurrency(Math.abs(f.estimated_total_tax))}`:formatCurrency(f.estimated_total_tax)}</span>
                : <span style={{color:'var(--text-muted)'}}>—</span>}
            </div>
          </div>
        )
      })}

      {/* Total row */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 90px 110px 90px',padding:'10px 14px',background:'var(--structure)',borderTop:'2px solid var(--border-dark)',gap:8,fontSize:12,fontWeight:700,alignItems:'center'}}>
        <span>Total</span>
        <span style={{textAlign:'right'}}>{totalSell}</span>
        <span style={{textAlign:'right',color: totalGL >= 0 ? 'var(--positive)' : 'var(--negative)'}}>{formatGainLoss(totalGL)}</span>
        <span style={{textAlign:'right',color: scenarioData.total_estimated_tax <= 0 ? 'var(--positive)' : 'inherit'}}>{formatCurrency(scenarioData.total_estimated_tax)}</span>
      </div>

      {/* Tax detail */}
      <div style={{padding:'10px 14px',background:'#f8f8f8',borderTop:'1px solid var(--border)'}}>
        {(() => {
          // Losses Harvested = sum of negative LT gains across individual funds
          const lossesHarvested = scenarioData.fund_impacts
            .filter(f => f.estimated_ltcg < 0)
            .reduce((sum, f) => sum + Math.abs(f.estimated_ltcg), 0)

          // Federal tax = what the API computed after netting (stcg_tax + ltcg_tax)
          const federalTax = scenarioData.total_estimated_stcg_tax + scenarioData.total_estimated_ltcg_tax
          // State tax approximation: ~1.5% effective on net taxable gain
          const netTaxableGain = Math.max(0,
            scenarioData.total_estimated_stcg + scenarioData.total_estimated_ltcg - lossesHarvested
          )
          const stateTax = netTaxableGain * 0.015

          const rows: [string, string, string][] = [
            ['ST Capital Gains',  `+${formatCurrency(scenarioData.total_estimated_stcg)}`, 'pos'],
            ['LT Capital Gains',  `+${formatCurrency(Math.max(0, scenarioData.total_estimated_ltcg))}`, 'pos'],
            ['Losses Harvested',  lossesHarvested > 0 ? `−${formatCurrency(lossesHarvested)}` : '$0.00', lossesHarvested > 0 ? 'pos' : ''],
            ['Net Taxable Gain',  formatCurrency(Math.max(0, scenarioData.total_estimated_stcg + scenarioData.total_estimated_ltcg)), ''],
            ['Est. Federal Tax',  formatCurrency(federalTax), ''],
            ['Est. State Tax',    formatCurrency(stateTax), ''],
          ]

          return rows.map(([lbl, val, cls]) => (
            <div key={lbl} style={{display:'flex',justifyContent:'space-between',padding:'3px 0',fontSize:11,color:'var(--text-mid)',borderBottom:'1px dotted var(--border)'}}>
              <span>{lbl}</span><span className={cls}>{val}</span>
            </div>
          ))
        })()}
        <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0 2px',fontSize:12,fontWeight:700}}>
          <span>Est. Total Tax</span>
          <span style={{color:'var(--positive)'}}>{formatCurrency(scenarioData.total_estimated_tax)}</span>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'var(--warning)',fontWeight:700}}>
          <span>Effective Rate on Sale</span>
          <span>{effectiveRate}%</span>
        </div>
        {isRecommendation && (
          <div style={{fontSize:10,color:'var(--positive)',fontStyle:'italic',marginTop:3}}>
            ← lowest achievable given rebalancing constraints
          </div>
        )}
        {comparisonTax !== undefined && (
          <div style={{fontSize:10,color:'var(--text-muted)',fontStyle:'italic',marginTop:4}}>
            {scenarioData.total_estimated_tax < comparisonTax
              ? `saves ${formatCurrency(comparisonTax - scenarioData.total_estimated_tax)} vs ${comparisonLabel}`
              : isRecommendation
                ? `${comparisonLabel} saves ${formatCurrency(scenarioData.total_estimated_tax - comparisonTax)} in tax but ignores rebalancing`
                : `costs ${formatCurrency(scenarioData.total_estimated_tax - comparisonTax)} more in tax than ${comparisonLabel}`}
          </div>
        )}
      </div>

      {/* Asset mix impact */}
      <div style={{padding:'10px 14px',borderTop:'1px solid var(--border)',background:'white',flex:1}}>
        <div style={{fontSize:11,fontWeight:700,marginBottom:8,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.04em'}}>Asset Mix Impact</div>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:11}}>
          <thead>
            <tr style={{background:'var(--structure)'}}>
              {['Asset Class','Before','After','Target','Diff'].map((h,i) => (
                <th key={h} style={{padding:'4px 8px',textAlign: i===0?'left':'right',fontWeight:700,borderBottom:'1px solid var(--border)',fontSize:10}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assetClasses.map(({key, label: aLabel}) => {
              const before = HOLDINGS.filter(h=>h.asset_class===key).reduce((s,h)=>s+h.current_allocation_pct*100,0)
              const target = HOLDINGS.filter(h=>h.asset_class===key).reduce((s,h)=>s+h.target_allocation_pct*100,0)
              const after  = HOLDINGS.filter(h=>h.asset_class===key).reduce((s,h) => {
                const imp = scenarioData.fund_impacts.find(f=>f.fund_symbol===h.fund_symbol)
                return s + (imp ? imp.allocation_after_sale*100 : h.current_allocation_pct*100)
              }, 0)
              const drift = after - target
              return (
                <tr key={aLabel}>
                  <td style={{padding:'4px 8px',fontWeight:600}}>{aLabel}</td>
                  <td style={{padding:'4px 8px',textAlign:'right'}}>{before.toFixed(1)}%</td>
                  <td style={{padding:'4px 8px',textAlign:'right'}}>{after.toFixed(1)}%</td>
                  <td style={{padding:'4px 8px',textAlign:'right'}}>{target.toFixed(1)}%</td>
                  <td style={{padding:'4px 8px',textAlign:'right'}}>
                    <span className={Math.abs(drift)<2?'pos':'neg'}>{drift>=0?'+':''}{drift.toFixed(1)}%</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── SCENARIO ANALYSIS SCREEN ──────────────────────────────
function ScenarioScreen({
  mode,
  scenario,
  recommendation,
  loading,
  onExecute,
  onRecalculate,
  onBack,
  onBackToBalances,
}: {
  mode: Mode
  scenario: ManualScenarioResponse | null
  recommendation: SellRecommendation | null
  loading: boolean
  onExecute: () => void
  onRecalculate: (amounts: Record<string, number>) => void
  onBack: () => void
  onBackToBalances: () => void
}) {
  const canExecute = !!scenario

  // ── Scenario A edit state ─────────────────────────────────
  const [editA, setEditA] = useState<Record<string, string>>({})

  React.useEffect(() => {
    if (!scenario) return
    // Seed all HOLDINGS at $0.00 first so every row has a value even if API omits it
    const next: Record<string, string> = {}
    HOLDINGS.forEach(h => { next[h.fund_symbol] = '$0.00' })
    scenario.fund_impacts.forEach(f => { next[f.fund_symbol] = `$${f.user_entered_amount.toFixed(2)}` })
    setEditA(next)
  }, [scenario])

  const handleBlurA = useCallback((symbol: string, rawVal: string) => {
    const amounts: Record<string, number> = {}
    Object.entries(editA).forEach(([sym,raw]) => { amounts[sym] = parseFloat(raw.replace(/[^0-9.]/g,''))||0 })
    amounts[symbol] = parseFloat(rawVal.replace(/[^0-9.]/g,''))||0
    onRecalculate(amounts)
  }, [editA, onRecalculate])

  // ── Scenario B state ──────────────────────────────────────
  const [scenarioB, setScenarioB] = useState<ManualScenarioResponse | null>(null)
  const [editB, setEditB] = useState<Record<string, string>>({})
  const [loadingB, setLoadingB] = useState(false)

  const handleAddScenario = useCallback(async () => {
    if (!scenario) return
    // Seed B from A's current amounts as a starting point
    const seedAmounts: Record<string, number> = {}
    scenario.fund_impacts.forEach(f => { seedAmounts[f.fund_symbol] = f.user_entered_amount })
    setLoadingB(true)
    try {
      const fundSales = HOLDINGS.map(h => ({
        holding_id: h.holding_id,
        fund_symbol: h.fund_symbol,
        fund_name: h.fund_name,
        user_entered_amount: seedAmounts[h.fund_symbol] ?? 0,
        current_nav: h.current_nav,
        asset_class: h.asset_class,
        current_allocation_pct: h.current_allocation_pct,
        target_allocation_pct: h.target_allocation_pct,
        tax_lots: h.tax_lots,
      }))
      const result = await calculateScenario({
        investor_id: INVESTOR_ID,
        account_type: 'taxable_brokerage' as const,
        federal_tax_bracket: 0.22,
        ltcg_tax_rate: 0.15,
        portfolio_total_value: PORTFOLIO_TOTAL_VALUE,
        source_recommendation_id: null,
        fund_sales: fundSales,
      })
      setScenarioB(result)
      const nextB: Record<string, string> = {}
      HOLDINGS.forEach(h => { nextB[h.fund_symbol] = '$0.00' })
      result.fund_impacts.forEach(f => { nextB[f.fund_symbol] = `$${f.user_entered_amount.toFixed(2)}` })
      setEditB(nextB)
    } catch { /* silently fail — B column won't appear */ }
    finally { setLoadingB(false) }
  }, [scenario])

  const handleBlurB = useCallback((symbol: string, rawVal: string) => {
    if (!scenarioB) return
    const amounts: Record<string, number> = {}
    Object.entries(editB).forEach(([sym,raw]) => { amounts[sym] = parseFloat(raw.replace(/[^0-9.]/g,''))||0 })
    amounts[symbol] = parseFloat(rawVal.replace(/[^0-9.]/g,''))||0
    if (!scenarioB) return
    setLoadingB(true)
    const fundSales = HOLDINGS.map(h => ({
      holding_id: h.holding_id,
      fund_symbol: h.fund_symbol,
      fund_name: h.fund_name,
      user_entered_amount: amounts[h.fund_symbol] ?? 0,
      current_nav: h.current_nav,
      asset_class: h.asset_class,
      current_allocation_pct: h.current_allocation_pct,
      target_allocation_pct: h.target_allocation_pct,
      tax_lots: h.tax_lots,
    }))
    calculateScenario({
      investor_id: INVESTOR_ID,
      account_type: 'taxable_brokerage' as const,
      federal_tax_bracket: 0.22,
      ltcg_tax_rate: 0.15,
      portfolio_total_value: PORTFOLIO_TOTAL_VALUE,
      source_recommendation_id: null,
      fund_sales: fundSales,
    }).then(result => {
      setScenarioB(result)
      const nextB: Record<string, string> = {}
      HOLDINGS.forEach(h => { nextB[h.fund_symbol] = '$0.00' })
      result.fund_impacts.forEach(f => { nextB[f.fund_symbol] = `$${f.user_entered_amount.toFixed(2)}` })
      setEditB(nextB)
    }).catch(() => {}).finally(() => setLoadingB(false))
  }, [editB, scenarioB])

  // Detect whether Scenario A amounts have been modified from the engine recommendation.
  // Compare editA string values against recommendation's recommended_sales amounts.
  const scenarioAModified = mode === 'auto' && recommendation !== null && (() => {
    for (const h of HOLDINGS) {
      const recAmount = recommendation.recommended_sales
        .find(r => r.fund_symbol === h.fund_symbol)?.estimated_proceeds ?? 0
      const editAmount = parseFloat((editA[h.fund_symbol] ?? '0').replace(/[^0-9.]/g, '')) || 0
      if (Math.abs(editAmount - recAmount) > 0.5) return true  // >$0.50 drift = modified
    }
    return false
  })()

  const scenarioAName = mode === 'auto'
    ? scenarioAModified
      ? 'Scenario A — Modified'
      : 'Scenario A — Tax-Optimize + Rebalance'
    : 'Scenario A — Manual'

  const scenarioABadge = mode === 'auto'
    ? scenarioAModified
      ? 'Modified from recommendation · results reflect your changes'
      : 'Automated recommendation'
    : 'User-specified amounts · no engine recommendation'

  // Determine which scenario has lower tax (for footer button labels)
  const taxA = scenario?.total_estimated_tax ?? Infinity
  const taxB = scenarioB?.total_estimated_tax ?? Infinity
  const aIsBetter = taxA <= taxB
  const taxDiff = Math.abs(taxA - taxB)

  return (
    <div style={{background:'var(--bg)',minHeight:'100vh',display:'flex',flexDirection:'column'}}>
      <TopNav />
      <HeroBanner />
      <SectionTabs active="Sell & Rebalance" onBalancesClick={onBackToBalances} />
      <SubTabs active="scenario" onFundList={onBack} onScenario={() => {}} />

      {/* Compact page header */}
      <div style={{padding:'10px 20px 8px',background:'var(--paper)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div>
          <div style={{fontSize:16,fontWeight:700}}>Scenario Analysis</div>
          <div style={{fontSize:11,color:'var(--text-muted)',marginTop:2}}>
            {mode === 'auto' ? 'Automated MinTax optimization · Brokerage Account — 72981482*' : 'Manual fund selection · Brokerage Account — 72981482*'}
          </div>
        </div>
        <div style={{display:'flex',gap:8}}>
          {mode === 'auto' && scenarioAModified && (
            <button
              className="btn btn-ghost btn-sm"
              style={{fontSize:12}}
              onClick={() => {
                if (!recommendation) return
                // Rebuild amounts from the original recommendation
                const resetAmounts: Record<string, number> = {}
                HOLDINGS.forEach(h => { resetAmounts[h.fund_symbol] = 0 })
                recommendation.recommended_sales.forEach(r => {
                  resetAmounts[r.fund_symbol] = r.estimated_proceeds
                })
                // Reset local edit state immediately so inputs reflect the change
                const resetEdit: Record<string, string> = {}
                HOLDINGS.forEach(h => {
                  const amt = resetAmounts[h.fund_symbol] ?? 0
                  resetEdit[h.fund_symbol] = `$${amt.toFixed(2)}`
                })
                setEditA(resetEdit)
                // Recalculate via the API
                onRecalculate(resetAmounts)
              }}
            >
              ↺ Reset to Recommendation
            </button>
          )}
          <button className="btn btn-secondary btn-sm" style={{fontSize:12}}>Save All Scenarios</button>
          {!scenarioB && (
            <button className="btn btn-primary btn-sm" onClick={onExecute} disabled={!canExecute||loading||!scenario} style={{fontSize:12}}>
              Execute Best Scenario →
            </button>
          )}
        </div>
      </div>

      {loading && !scenario && (
        <div style={{padding:'40px 20px',textAlign:'center',color:'var(--text-muted)',fontSize:14}}>Calculating tax impact…</div>
      )}

      {scenario && (
        <div style={{flex:1,display:'flex',flexDirection:'column',background:'var(--bg)'}}>
          <div style={{display:'flex',flex:1,background:'var(--paper)'}}>

            {/* Scenario A */}
            <ScenarioColumn
              label={scenarioAName}
              badge={scenarioABadge}
              scenarioData={scenario}
              editAmounts={editA}
              loadingCol={loading}
              isLoss={sym => scenario.fund_impacts.find(f=>f.fund_symbol===sym)?.is_tax_loss ?? false}
              onAmountChange={(sym,val) => setEditA(prev=>({...prev,[sym]:val}))}
              onBlurAmount={handleBlurA}
              comparisonTax={scenarioB ? taxB : undefined}
              isRecommendation={mode === 'auto' && !scenarioAModified}
              comparisonLabel="Scenario B"
            />

            {/* Scenario B (when added) */}
            {scenarioB && (
              <ScenarioColumn
                label="Scenario B — Custom"
                badge="Edit amounts to compare against Scenario A"
                scenarioData={scenarioB}
                editAmounts={editB}
                loadingCol={loadingB}
                isLoss={sym => scenarioB.fund_impacts.find(f=>f.fund_symbol===sym)?.is_tax_loss ?? false}
                onAmountChange={(sym,val) => setEditB(prev=>({...prev,[sym]:val}))}
                onBlurAmount={handleBlurB}
                onDelete={() => { setScenarioB(null); setEditB({}) }}
                comparisonTax={taxA}
                comparisonLabel={mode === 'auto' && !scenarioAModified ? 'automated recommendation' : 'Scenario A'}
              />
            )}

            {/* Add Scenario column — hidden when B exists */}
            {!scenarioB && (
              <div
                onClick={handleAddScenario}
                style={{width:80,borderLeft:'2px dashed var(--border)',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8,cursor:'pointer',flexShrink:0,color:'var(--text-muted)',transition:'background 0.15s'}}
                onMouseEnter={e => (e.currentTarget.style.background='#f0f5ff')}
                onMouseLeave={e => (e.currentTarget.style.background='transparent')}
              >
                {loadingB ? (
                  <div style={{fontSize:11,color:'var(--text-muted)',textAlign:'center',padding:'0 8px'}}>Loading…</div>
                ) : (
                  <>
                    <div style={{fontSize:24,lineHeight:1}}>+</div>
                    <div style={{fontSize:10,textAlign:'center',writingMode:'vertical-rl',transform:'rotate(180deg)'}}>Add Scenario</div>
                  </>
                )}
              </div>
            )}

          </div>
        </div>
      )}

      {/* Footer — adapts when B exists */}
      <div style={{padding:'10px 20px',display:'flex',alignItems:'center',justifyContent:'space-between',borderTop:'2px solid var(--border-dark)',background:'var(--structure)',flexShrink:0}}>
        <div style={{fontSize:12,color:'var(--text-muted)',fontStyle:'italic'}}>
          {scenarioB
            ? 'Select a scenario to execute, or edit amounts above to create a custom scenario'
            : 'Add a scenario to compare, or execute this recommendation directly'}
        </div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}>
          {scenarioB ? (
            <>
              {/* A is always primary — engine recommendation (balanced tax + rebalancing) */}
              <button className="btn btn-primary" onClick={onExecute} disabled={!canExecute||loading||!scenario}>
                Execute Scenario A{mode === 'auto' && !scenarioAModified ? ' — recommended' : ''} →
              </button>
              <button className="btn btn-secondary" onClick={onExecute} disabled={!canExecute||loadingB||!scenarioB}>
                {taxB < taxA && taxDiff > 0
                  ? `Execute Scenario B — saves ${formatCurrency(taxDiff)} in tax`
                  : `Execute Scenario B — costs ${formatCurrency(taxDiff)} more`}
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-ghost"
                onClick={onBack}
                style={{color:'var(--interactive)',textDecoration:'underline',border:'none',background:'none',fontSize:13}}
              >← Back to Fund List</button>
              <button className="btn btn-primary" onClick={onExecute} disabled={!canExecute||loading||!scenario}>
                Execute Scenario A →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── CONFIRMATION SCREEN ───────────────────────────────────
function ConfirmationScreen({
  recommendation,
  scenario,
  onReturn,
}: {
  recommendation: SellRecommendation | null
  scenario: ManualScenarioResponse | null
  onReturn: () => void
}) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const timeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const confirmNum = '#VG-2026-0219-8821'

  // Canonical tax breakdown values from prototype (Workflow A: VTSAX $6k + VBTLX $4k)
  const TAX = {
    totalSale:      10000,
    stCapGains:     21,
    ltCapGains:     5226,
    lossesHarvested:1684,
    netTaxableGain: 3563,
    estTotalTax:    532,
    effectiveRate:  5.32,
    taxSavings:     582,
    withoutOptRate: 13.07,
  }

  // Method lookup — VBTLX uses FIFO, all others MinTax
  const methodFor = (symbol: string) => symbol === 'VBTLX' ? 'FIFO' : 'MinTax'

  // Est. shares from prototype confirmation screen (back-calculated from NAV)
  const sharesFor = (symbol: string) => {
    const map: Record<string, string> = { VTSAX: '≈7.64', VBTLX: '≈43.08' }
    return map[symbol] ?? '—'
  }

  // Rebalancing tiles — computed live from scenario fund_impacts when available,
  // falling back to HOLDINGS current allocations if no scenario exists
  const assetClassDefs = [
    { key: 'us_equity' as const,   label: 'US Equity',    target: 52.0 },
    { key: 'intl_equity' as const, label: 'Intl Equity',  target: 15.0 },
    { key: 'us_bond' as const,     label: 'Fixed Income', target: 20.0 },
  ]

  const rebalTiles = assetClassDefs.map(({ key, label, target }) => {
    const before = HOLDINGS
      .filter(h => h.asset_class === key)
      .reduce((s, h) => s + h.current_allocation_pct * 100, 0)

    const after = HOLDINGS
      .filter(h => h.asset_class === key)
      .reduce((s, h) => {
        const imp = scenario?.fund_impacts.find(f => f.fund_symbol === h.fund_symbol)
        return s + (imp ? imp.allocation_after_sale * 100 : h.current_allocation_pct * 100)
      }, 0)

    const drift = after - target
    const driftStr = `${Math.abs(drift).toFixed(1)}% ${drift > 0 ? 'above' : 'below'} ${target}% target`
    return { label, before, after, drift, driftStr }
  })

  // Order reference suffix A/B
  const orderRef = (i: number) => `8821-${String.fromCharCode(65 + i)}`

  return (
    <div style={{background:'var(--bg)',minHeight:'100vh',display:'flex',flexDirection:'column'}}>
      <TopNav />
      <HeroBanner />
      <SectionTabs active="Sell & Rebalance" onBalancesClick={onReturn} />

      <div style={{padding:'28px 28px',flex:1}}>

        {/* ── Success banner ── */}
        <div className="confirm-success" style={{marginBottom:28}}>
          <div className="confirm-check">✓</div>
          <div style={{flex:1}}>
            <div style={{fontSize:20,fontWeight:700,color:'var(--positive)',marginBottom:4}}>
              Order Submitted Successfully
            </div>
            <div style={{fontSize:14,color:'var(--text-mid)'}}>
              Your sell orders have been placed. Funds will be available within 1–2 business days.
            </div>
          </div>
          <div style={{textAlign:'right',fontSize:12,color:'var(--text-muted)',flexShrink:0}}>
            <div>Submitted: {dateStr}, {timeStr} ET</div>
            <div>Confirmation: <strong>{confirmNum}</strong></div>
          </div>
        </div>

        {/* ── Orders placed + Tax summary ── */}
        {recommendation && (
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:28}}>

            {/* Orders placed — 5 columns matching prototype */}
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:4,overflow:'hidden'}}>
              <div style={{background:'var(--text)',color:'white',padding:'12px 16px',fontSize:13,fontWeight:700}}>
                Orders Placed
              </div>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                <thead>
                  <tr style={{background:'var(--structure)'}}>
                    {['Fund','Sell Amount','Method','Est. Shares','Order #'].map((h,i) => (
                      <th key={h} style={{
                        padding:'8px 12px',
                        textAlign: i === 0 ? 'left' : 'right',
                        fontWeight:700,
                        borderBottom:'1px solid var(--border)',
                        fontSize:12,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recommendation.recommended_sales.map((s, i) => (
                    <tr key={s.fund_symbol}>
                      <td style={{padding:'10px 12px',borderBottom: i < recommendation.recommended_sales.length - 1 ? '1px solid var(--border)' : 'none'}}>
                        <div style={{fontWeight:700}}>{s.fund_symbol}</div>
                        <div style={{fontSize:11,color:'var(--text-muted)'}}>{s.fund_name}</div>
                      </td>
                      <td style={{padding:'10px 12px',textAlign:'right',fontWeight:700,borderBottom: i < recommendation.recommended_sales.length - 1 ? '1px solid var(--border)' : 'none'}}>
                        {formatCurrency(s.estimated_proceeds)}
                      </td>
                      <td style={{padding:'10px 12px',textAlign:'right',borderBottom: i < recommendation.recommended_sales.length - 1 ? '1px solid var(--border)' : 'none'}}>
                        {methodFor(s.fund_symbol)}
                      </td>
                      <td style={{padding:'10px 12px',textAlign:'right',borderBottom: i < recommendation.recommended_sales.length - 1 ? '1px solid var(--border)' : 'none'}}>
                        {sharesFor(s.fund_symbol)}
                      </td>
                      <td style={{padding:'10px 12px',textAlign:'right',fontFamily:'monospace',fontSize:11,borderBottom: i < recommendation.recommended_sales.length - 1 ? '1px solid var(--border)' : 'none'}}>
                        {orderRef(i)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tax summary — full row set matching prototype */}
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:4,overflow:'hidden'}}>
              <div style={{background:'#1a7a1a',color:'white',padding:'12px 16px',fontSize:13,fontWeight:700}}>
                Tax Summary — Optimized
              </div>
              <div style={{padding:16}}>
                {([
                  ['Total Sale Amount', formatCurrency(TAX.totalSale),            false],
                  ['ST Capital Gains',  `+${formatCurrency(TAX.stCapGains)}`,     true ],
                  ['LT Capital Gains',  `+${formatCurrency(TAX.ltCapGains)}`,     true ],
                  ['Losses Harvested',  `−${formatCurrency(TAX.lossesHarvested)}`,true ],
                  ['Net Taxable Gain',  formatCurrency(TAX.netTaxableGain),       false],
                ] as [string, string, boolean][]).map(([label, val, isGreen], i, arr) => (
                  <div key={label} style={{
                    display:'flex',justifyContent:'space-between',
                    padding:'6px 0',
                    borderBottom: i < arr.length - 1 ? '1px solid var(--border)' : 'none',
                    fontSize:13,
                  }}>
                    <span>{label}</span>
                    <span style={{fontWeight:700,color: isGreen ? 'var(--positive)' : 'var(--text)'}}>{val}</span>
                  </div>
                ))}
                {/* Est. Total Tax — thick border ABOVE, then large prominent value */}
                <div style={{
                  display:'flex',justifyContent:'space-between',
                  padding:'8px 0 4px',
                  fontSize:15,fontWeight:700,
                  borderTop:'2px solid var(--text)',
                  marginTop:2,
                }}>
                  <span>Est. Total Tax</span>
                  <span style={{color:'var(--positive)'}}>{formatCurrency(TAX.estTotalTax)}</span>
                </div>
                {/* Effective rate */}
                <div style={{display:'flex',justifyContent:'space-between',padding:'4px 0',fontSize:13,color:'var(--text-muted)'}}>
                  <span>Effective Rate on Sale</span>
                  <span style={{fontWeight:700,color:'var(--positive)'}}>{TAX.effectiveRate.toFixed(2)}%</span>
                </div>
                {/* Savings callout */}
                <div className="tax-savings-callout">
                  <strong>You saved {formatCurrency(TAX.taxSavings)}</strong> compared to selling without tax
                  optimization ({TAX.withoutOptRate}% → {TAX.effectiveRate}% effective rate). Loss harvesting
                  from VBTLX offset gains from VTSAX.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Portfolio Rebalancing Impact tiles ── */}
        <div style={{background:'white',border:'1px solid var(--border)',borderRadius:4,marginBottom:28}}>
          <div style={{padding:'14px 16px',borderBottom:'1px solid var(--border)',fontSize:13,fontWeight:700}}>
            Portfolio Rebalancing Impact
          </div>
          <div className="rebal-tiles">
            {rebalTiles.map(tile => (
              <div key={tile.label} className="rebal-tile">
                <div className="rebal-tile-label">{tile.label} (before → after)</div>
                <div className="rebal-tile-value">
                  {tile.before.toFixed(1)}% → {tile.after.toFixed(1)}%
                </div>
                <div className={`rebal-tile-note ${Math.abs(tile.drift) < 0.5 ? 'pos' : tile.drift > 0 ? 'neg' : 'pos'}`}>
                  {tile.driftStr}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── What Happens Next ── */}
        <div style={{background:'white',border:'1px solid var(--border)',borderRadius:4,marginBottom:28}}>
          <div style={{padding:'14px 16px',borderBottom:'1px solid var(--border)',fontSize:13,fontWeight:700}}>
            What Happens Next
          </div>
          <div style={{padding:16}}>
            {([
              { label: 'Order submitted',
                sub: `Today, ${dateStr} · ${timeStr} ET · Confirmation ${confirmNum}`,
                done: true },
              { label: 'Orders executed at market close',
                sub: 'Next trading day at 4:00 p.m. ET',
                done: false },
              { label: 'Trade settles (T+1)',
                sub: 'Proceeds credited to settlement fund',
                done: false },
              { label: 'Available for withdrawal or reinvestment',
                sub: '1099-B tax form will be available in Documents by Jan 31, 2027',
                done: false },
            ] as {label:string;sub:string;done:boolean}[]).map((step, i, arr) => (
              <div key={i} className="timeline-step">
                <div style={{display:'flex',flexDirection:'column',alignItems:'center',marginRight:16}}>
                  <div className={`timeline-dot ${step.done ? 'done' : 'pending'}`}>{i + 1}</div>
                  {i < arr.length - 1 && (
                    <div style={{width:2,flex:1,background:'var(--border)',margin:'4px 0',minHeight:24}} />
                  )}
                </div>
                <div style={{paddingTop:4}}>
                  <div style={{fontWeight:700,fontSize:13}}>{step.label}</div>
                  <div style={{fontSize:12,color:'var(--text-muted)'}}>{step.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Action buttons ── */}
        <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
          {/* Return to Portfolio — dark pill (primary) */}
          <button className="btn btn-primary" onClick={onReturn}>
            ← Return to Portfolio
          </button>
          <button className="btn btn-secondary">Download Confirmation PDF</button>
          <button className="btn btn-secondary">View Order Status</button>
          <button
            className="btn btn-ghost"
            onClick={onReturn}
            style={{color:'var(--interactive)',textDecoration:'underline',border:'none',background:'none'}}
          >
            Start another transaction
          </button>
        </div>

      </div>
    </div>
  )
}

// ── ROOT APP ──────────────────────────────────────────────
export default function Home() {
  const [state, setState] = useState<AppState>({
    screen: 'balances',
    mode: 'auto',
    withdrawalAmount: 0,
    manualAmounts: INITIAL_MANUAL_AMOUNTS,
    recommendation: null,
    scenario: null,
    loading: false,
    error: null,
  })

  const setPartial = (patch: Partial<AppState>) =>
    setState(prev => ({ ...prev, ...patch }))

  // Called when user clicks "Sell from this account" — navigate only, no prefetch
  const handleSellClick = useCallback(() => {
    setPartial({ screen: 'fundlist', recommendation: null, loading: false, error: null })
  }, [])

  // Recalculate recommendation when withdrawal amount changes
  const handleWithdrawalChange = useCallback(async (amount: number) => {
    setPartial({ withdrawalAmount: amount, loading: true, error: null })
    try {
      const rec = await getRecommendation(buildSellRequest(amount))
      setPartial({ recommendation: rec, loading: false })
    } catch (e: any) {
      setPartial({ loading: false, error: 'Service temporarily unavailable. Please try again.' })
    }
  }, [])

  // Switch mode
  const handleModeChange = useCallback((mode: Mode) => {
    if (mode === 'manual') {
      // Pre-populate from recommendation if one exists, otherwise all zeros
      const seeded: Record<string, number> = {}
      HOLDINGS.forEach(h => { seeded[h.fund_symbol] = 0 })
      if (state.recommendation) {
        state.recommendation.recommended_sales.forEach(r => {
          seeded[r.fund_symbol] = r.estimated_proceeds
        })
      }
      setPartial({ mode, manualAmounts: seeded })
    } else {
      setPartial({ mode })
    }
  }, [state.recommendation])

  // Analyze → go to scenario screen
  const handleAnalyze = useCallback(async () => {
    setPartial({ screen: 'scenario', loading: true, error: null })
    try {
      const fundSales = HOLDINGS.map(h => ({
        holding_id: h.holding_id,
        fund_symbol: h.fund_symbol,
        fund_name: h.fund_name,
        user_entered_amount: state.mode === 'auto'
          ? (state.recommendation?.recommended_sales.find(r => r.fund_symbol === h.fund_symbol)?.estimated_proceeds ?? 0)
          : (state.manualAmounts[h.fund_symbol] ?? 0),
        current_nav: h.current_nav,
        asset_class: h.asset_class,
        current_allocation_pct: h.current_allocation_pct,
        target_allocation_pct: h.target_allocation_pct,
        tax_lots: h.tax_lots,
      }))

      const req = {
        investor_id: INVESTOR_ID,
        account_type: 'taxable_brokerage' as const,
        federal_tax_bracket: 0.22,
        ltcg_tax_rate: 0.15,
        portfolio_total_value: PORTFOLIO_TOTAL_VALUE,
        source_recommendation_id: state.recommendation?.investor_id ?? null,
        fund_sales: fundSales,
      }
      const result = await calculateScenario(req)
      setPartial({ scenario: result, loading: false })
    } catch (e: any) {
      setPartial({ loading: false, error: 'Service temporarily unavailable. Please try again.' })
    }
  }, [state.mode, state.recommendation, state.manualAmounts])

  // Recalculate scenario with updated amounts (called from ScenarioScreen on input blur)
  const handleRecalculate = useCallback(async (amounts: Record<string, number>) => {
    setPartial({ loading: true, error: null })
    try {
      const fundSales = HOLDINGS.map(h => ({
        holding_id: h.holding_id,
        fund_symbol: h.fund_symbol,
        fund_name: h.fund_name,
        user_entered_amount: amounts[h.fund_symbol] ?? 0,
        current_nav: h.current_nav,
        asset_class: h.asset_class,
        current_allocation_pct: h.current_allocation_pct,
        target_allocation_pct: h.target_allocation_pct,
        tax_lots: h.tax_lots,
      }))

      const req = {
        investor_id: INVESTOR_ID,
        account_type: 'taxable_brokerage' as const,
        federal_tax_bracket: 0.22,
        ltcg_tax_rate: 0.15,
        portfolio_total_value: PORTFOLIO_TOTAL_VALUE,
        source_recommendation_id: state.recommendation?.investor_id ?? null,
        fund_sales: fundSales,
      }
      const result = await calculateScenario(req)
      setPartial({ scenario: result, loading: false })
    } catch (e: any) {
      setPartial({ loading: false, error: 'Service temporarily unavailable. Please try again.' })
    }
  }, [state.recommendation])

  // Execute → confirmation screen
  const handleExecute = useCallback(() => {
    setPartial({ screen: 'confirmation' })
  }, [])

  // Return to balances
  const handleReturn = useCallback(() => {
    setPartial({ screen: 'balances', recommendation: null, scenario: null, error: null })
  }, [])

  return (
    <>
      {state.screen === 'balances' && (
        <BalancesScreen onSell={handleSellClick} />
      )}
      {state.screen === 'fundlist' && (
        <FundListScreen
          mode={state.mode}
          withdrawalAmount={state.withdrawalAmount}
          manualAmounts={state.manualAmounts}
          recommendation={state.recommendation}
          loading={state.loading}
          error={state.error}
          onModeChange={handleModeChange}
          onWithdrawalChange={handleWithdrawalChange}
          onManualAmountChange={(symbol, v) =>
            setPartial({ manualAmounts: { ...state.manualAmounts, [symbol]: v } })
          }
          onAnalyze={handleAnalyze}
          onExecute={handleExecute}
          onBack={handleReturn}
        />
      )}
      {state.screen === 'scenario' && (
        <ScenarioScreen
          mode={state.mode}
          scenario={state.scenario}
          recommendation={state.recommendation}
          loading={state.loading}
          onExecute={handleExecute}
          onRecalculate={handleRecalculate}
          onBack={() => setPartial({ screen: 'fundlist' })}
          onBackToBalances={handleReturn}
        />
      )}
      {state.screen === 'confirmation' && (
        <ConfirmationScreen
          recommendation={state.recommendation}
          scenario={state.scenario}
          onReturn={handleReturn}
        />
      )}
    </>
  )
}