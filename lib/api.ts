// lib/api.ts

import {
  SellRequest,
  SellRecommendation,
  ManualScenarioRequest,
  ManualScenarioResponse,
} from './types'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export async function getRecommendation(request: SellRequest): Promise<SellRecommendation> {
  const res = await fetch(`${API_BASE}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!res.ok) throw new Error(`/recommend failed: ${res.status}`)
  return res.json()
}

export async function calculateScenario(
  request: ManualScenarioRequest
): Promise<ManualScenarioResponse> {
  const res = await fetch(`${API_BASE}/scenario`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!res.ok) throw new Error(`/scenario failed: ${res.status}`)
  return res.json()
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value)
}

export function formatPct(value: number): string {
  return (value * 100).toFixed(2) + '%'
}

export function formatGainLoss(value: number): string {
  const prefix = value >= 0 ? '+' : '−'
  return prefix + formatCurrency(Math.abs(value))
}
