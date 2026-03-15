// lib/types.ts

export type AccountType = 'taxable_brokerage' | 'traditional_ira' | 'roth_ira'
export type AssetClass = 'us_equity' | 'intl_equity' | 'us_bond' | 'intl_bond' | 'cash_equivalent'

export interface TaxLot {
  lot_id: string
  holding_id: string
  purchase_date: string
  shares: number
  cost_per_share: number
  current_nav: number
}

export interface FundHolding {
  holding_id: string
  account_id: string
  fund_symbol: string
  fund_name: string
  total_shares: number
  current_nav: number
  asset_class: AssetClass
  target_allocation_pct: number
  current_allocation_pct: number
  tax_lots: TaxLot[]
}

export interface SellRequest {
  investor_id: string
  account_type: AccountType
  target_withdrawal_amount: number
  federal_tax_bracket: number
  ltcg_tax_rate: number
  holdings: FundHolding[]
}

export interface RecommendedFundSale {
  fund_symbol: string
  fund_name: string
  shares_to_sell: number
  estimated_proceeds: number
  estimated_tax_impact: number
  tax_savings_vs_fifo: number
  rationale: string
}

export interface SellRecommendation {
  investor_id: string
  total_proceeds: number
  total_estimated_tax: number
  effective_tax_rate_on_sale: number
  recommended_sales: RecommendedFundSale[]
}

export interface ManualFundSale {
  holding_id: string
  fund_symbol: string
  fund_name: string
  user_entered_amount: number
  current_nav: number
  asset_class: AssetClass
  current_allocation_pct: number
  target_allocation_pct: number
  tax_lots: TaxLot[]
}

export interface ScenarioTaxImpact {
  fund_symbol: string
  fund_name: string
  user_entered_amount: number
  derived_shares: number
  estimated_stcg: number
  estimated_ltcg: number
  estimated_stcg_tax: number
  estimated_ltcg_tax: number
  estimated_total_tax: number
  is_tax_loss: boolean
  allocation_after_sale: number
  warning: string | null
}

export interface ManualScenarioRequest {
  investor_id: string
  account_type: AccountType
  federal_tax_bracket: number
  ltcg_tax_rate: number
  portfolio_total_value: number
  source_recommendation_id: string | null
  fund_sales: ManualFundSale[]
}

export interface ManualScenarioResponse {
  investor_id: string
  source_recommendation_id: string | null
  total_sell_amount: number
  total_estimated_stcg: number
  total_estimated_ltcg: number
  total_estimated_stcg_tax: number
  total_estimated_ltcg_tax: number
  total_estimated_tax: number
  effective_tax_rate_on_sale: number
  fund_impacts: ScenarioTaxImpact[]
}

export type Screen = 'balances' | 'fundlist' | 'scenario' | 'confirmation'
export type Mode = 'auto' | 'manual'