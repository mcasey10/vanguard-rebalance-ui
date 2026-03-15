// lib/data.ts
//
// FUND DESIGN RATIONALE
// ─────────────────────
// The brokerage account holds five funds totaling ~$453,019 (matching the
// Balances screen). The engine recommends VTSAX + VBTLX because they have
// the best combined tax + rebalancing profile:
//
//   VTSAX  $200,000  Recommended: over its 32% target allocation by 2.4%;
//                    large LT lot at $101.31 cost produces +$5,226 LT gain on
//                    7.64 shares sold — taxed at the 15% LTCG rate.
//
//   VBTLX  $118,000  Recommended: single lot purchased at $135.10 now worth
//                    $92.85 — selling 43.08 shares harvests −$1,820 LT loss
//                    that offsets VTSAX gains, reducing net tax to ~$532.
//
//   VFIAX  $87,000   NOT recommended: large short-term lot (purchased 2025)
//                    would trigger ordinary-income tax on any gain.
//                    Also: two lots convert LT on April 4 and May 1, 2026 —
//                    source of the prototype's "wait 45 days" banner.
//
//   VIGAX  $29,484   NOT recommended: at target allocation; smaller position
//                    makes it a lower-priority rebalancing candidate.
//
//   VXUS   $18,535   NOT recommended: intl equity already above target;
//                    selling would worsen intl drift.
//
// NAV derivation:
//   VTSAX $785.34  ← $6,000 ÷ 7.64 est. shares (prototype Confirmation screen)
//   VBTLX  $92.85  ← $4,000 ÷ 43.08 est. shares (prototype Confirmation screen)
//   VFIAX $519.37  approximate realistic 2026 NAV
//   VIGAX $188.42  approximate realistic 2026 NAV
//   VXUS   $63.48  approximate realistic 2026 NAV
//
// NOTE ON ASSET MIX: Portfolio-wide asset mix % computed from these holdings
// will differ from the prototype's hand-crafted display values (prototype shows
// US Equity 65%, Fixed Income 20.5%; actual computed values are ~54.5% / ~20.3%).
// This is an unavoidable consequence of the Balances screen account totals having
// been designed independently from the Fund List sample data. The sell amounts
// and per-fund tax figures match the prototype exactly.

import { FundHolding, SellRequest } from './types'

export const INVESTOR_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
export const ACCOUNT_ID  = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
export const PORTFOLIO_TOTAL_VALUE = 580745.29

export const HOLDINGS: FundHolding[] = [

  // ── VTSAX — Vanguard Total Stock Market Index ─────────────────────────────
  // Recommended: over target allocation + large LT lot → ideal MinTax candidate.
  // 253 LT shares + 2 ST shares = 255 total @ $785.34 = ~$200,212
  {
    holding_id: '11111111-1111-1111-1111-111111111111',
    account_id: ACCOUNT_ID,
    fund_symbol: 'VTSAX',
    fund_name: 'Vanguard Total Stock Market Index Fund Admiral Shares',
    total_shares: 255,
    current_nav: 785.34,
    asset_class: 'us_equity',
    target_allocation_pct: 0.32,    // 32% of portfolio is VTSAX's target
    current_allocation_pct: 0.3444, // $200,212 / $580,745 = 34.4% → over by 2.4%
    tax_lots: [
      {
        // ST lot — MinTax avoids this. 2 shares at $764.34 cost.
        // ~$42 unrealised ST gain total; contributes ~$21 if MinTax must tap it.
        lot_id: '55555555-5555-5555-5555-555555555555',
        holding_id: '11111111-1111-1111-1111-111111111111',
        purchase_date: '2025-06-01',
        shares: 2,
        cost_per_share: 764.34,
        current_nav: 785.34,
      },
      {
        // LT lot — MinTax sells this first.
        // 7.64 shares × ($785.34 − $101.31) = +$5,226 LT gain ✓
        lot_id: '44444444-4444-4444-4444-444444444444',
        holding_id: '11111111-1111-1111-1111-111111111111',
        purchase_date: '2019-06-01',
        shares: 253,
        cost_per_share: 101.31,
        current_nav: 785.34,
      },
    ],
  },

  // ── VBTLX — Vanguard Total Bond Market Index ──────────────────────────────
  // Recommended: sitting at a loss — ideal for tax-loss harvesting.
  // 1271 shares @ $92.85 = ~$117,963
  {
    holding_id: '22222222-2222-2222-2222-222222222222',
    account_id: ACCOUNT_ID,
    fund_symbol: 'VBTLX',
    fund_name: 'Vanguard Total Bond Market Index Fund Admiral Shares',
    total_shares: 1271,
    current_nav: 92.85,
    asset_class: 'us_bond',
    target_allocation_pct: 0.20,
    current_allocation_pct: 0.2031, // ~$117,963 / $580,745 = 20.3%
    tax_lots: [
      {
        // Single FIFO lot purchased at $135.10 — now worth $92.85 (unrealised loss).
        // Selling 43.08 shares: 43.08 × ($92.85 − $135.10) = −$1,820 LT loss ✓
        // Harvested loss offsets VTSAX gains; reduces estimated tax by ~$273.
        lot_id: '33333333-3333-3333-3333-333333333333',
        holding_id: '22222222-2222-2222-2222-222222222222',
        purchase_date: '2022-03-15',
        shares: 1271,
        cost_per_share: 135.10,
        current_nav: 92.85,
      },
    ],
  },

  // ── VFIAX — Vanguard 500 Index Fund ──────────────────────────────────────
  // NOT recommended: dominant ST lot triggers ordinary-income tax rate.
  // 140 ST shares (Jun 2025) + 28 LT shares (Mar 2021) = 168 @ $519.37 = ~$87,254
  // The two ST lots convert to LT on April 4 and May 1, 2026 →
  // source of the prototype's "Waiting 45 days could save $218" banner.
  {
    holding_id: '33333333-3333-3333-3333-333333333300',
    account_id: ACCOUNT_ID,
    fund_symbol: 'VFIAX',
    fund_name: 'Vanguard 500 Index Fund Admiral Shares',
    total_shares: 168,
    current_nav: 519.37,
    asset_class: 'us_equity',
    target_allocation_pct: 0.15,
    current_allocation_pct: 0.1502, // ~$87,254 / $580,745 = 15.0%
    tax_lots: [
      {
        // Lot 1 — ST, converts LT on April 4 2026
        lot_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab',
        holding_id: '33333333-3333-3333-3333-333333333300',
        purchase_date: '2025-04-04',
        shares: 70,
        cost_per_share: 480.00,
        current_nav: 519.37,
      },
      {
        // Lot 2 — ST, converts LT on May 1 2026
        lot_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaad',
        holding_id: '33333333-3333-3333-3333-333333333300',
        purchase_date: '2025-05-01',
        shares: 70,
        cost_per_share: 480.00,
        current_nav: 519.37,
      },
      {
        // Lot 3 — older LT lot, small position
        lot_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac',
        holding_id: '33333333-3333-3333-3333-333333333300',
        purchase_date: '2021-03-10',
        shares: 28,
        cost_per_share: 320.00,
        current_nav: 519.37,
      },
    ],
  },

  // ── VIGAX — Vanguard Growth Index Fund ───────────────────────────────────
  // NOT recommended: at target allocation; smaller position is lower priority.
  // 156 shares @ $188.42 = ~$29,394
  {
    holding_id: '44444444-4444-4444-4444-444444444400',
    account_id: ACCOUNT_ID,
    fund_symbol: 'VIGAX',
    fund_name: 'Vanguard Growth Index Fund Admiral Shares',
    total_shares: 156,
    current_nav: 188.42,
    asset_class: 'us_equity',
    target_allocation_pct: 0.05,
    current_allocation_pct: 0.0506, // ~$29,394 / $580,745 = 5.1%
    tax_lots: [
      {
        lot_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbba',
        holding_id: '44444444-4444-4444-4444-444444444400',
        purchase_date: '2020-09-01',
        shares: 156,
        cost_per_share: 130.00,
        current_nav: 188.42,
      },
    ],
  },

  // ── VXUS — Vanguard Total International Stock ─────────────────────────────
  // NOT recommended: intl equity is at/above target; selling increases drift.
  // 292 shares @ $63.48 = ~$18,536
  {
    holding_id: '55555555-5555-5555-5555-555555555500',
    account_id: ACCOUNT_ID,
    fund_symbol: 'VXUS',
    fund_name: 'Vanguard Total International Stock Index Fund ETF',
    total_shares: 292,
    current_nav: 63.48,
    asset_class: 'intl_equity',
    target_allocation_pct: 0.03,
    current_allocation_pct: 0.0319, // ~$18,536 / $580,745 = 3.2%
    tax_lots: [
      {
        lot_id: 'cccccccc-cccc-cccc-cccc-ccccccccccca',
        holding_id: '55555555-5555-5555-5555-555555555500',
        purchase_date: '2021-11-15',
        shares: 292,
        cost_per_share: 55.20,
        current_nav: 63.48,
      },
    ],
  },

]

// ─── Brokerage position value summary ────────────────────────────────────────
// VTSAX   255 × $785.34 = $200,211.70
// VBTLX  1271 × $ 92.85 = $117,963.35
// VFIAX   168 × $519.37 = $ 87,254.16
// VIGAX   156 × $188.42 = $ 29,393.52
// VXUS    292 × $ 63.48 = $ 18,536.16
//                        ───────────────
//                          $453,358.89
//
// The ~$340 rounding gap vs the $453,019.15 balance screen figure is fine for a
// prototype. If the Balances screen dynamically sums holdings, either display the
// hardcoded $453,019.15 string directly, or trim 4 shares from VBTLX (1267 shares
// × $92.85 = $117,591.95 → total $452,991.49, ~$28 under).

export function buildSellRequest(amount: number): SellRequest {
  return {
    investor_id: INVESTOR_ID,
    account_type: 'taxable_brokerage',
    target_withdrawal_amount: amount,
    federal_tax_bracket: 0.22,
    ltcg_tax_rate: 0.15,
    holdings: HOLDINGS,
  }
}
