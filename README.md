# Vanguard Sell & Rebalance Tool — UI

A self-initiated portfolio project by [Michael Casey](https://github.com/mcasey10), Principal Product Designer. This is the Next.js frontend for a hypothetical Vanguard Sell & Rebalance Tool, built to demonstrate AI-assisted product design competency and production-fidelity interaction design.

**This project is not affiliated with Vanguard.** It is a design portfolio piece demonstrating information architecture, interaction design, and AI-collaborative workflow within the context of an existing financial portal.

---

## What it is

A fully interactive proof-of-concept — a working application with real API-backed tax calculations, live scenario comparison, and an end-to-end workflow from account selection through order confirmation. It represents a vertical slice of the Vanguard personal investor portal, covering the full depth of the Sell & Rebalance workflow within the broader product's navigation structure.

**Workflow A — Automated mode**
Enter a target sell amount. The backend analyzes your cost basis lots and recommends which funds to sell to raise that amount while minimizing capital gains tax and improving portfolio balance. Results are shown in the Scenario Analysis screen where sell amounts can be adjusted and compared side by side.

**Workflow B — Manual mode**
Enter sell amounts per fund manually. The sticky footer updates in real time with estimated tax impact using a lot-level MinTax calculation. Switch to Scenario Analysis to run a full comparison.

---

## Stack

- **Framework:** Next.js 16 (App Router)
- **Styling:** CSS custom properties, no component library
- **API:** FastAPI backend — [`vanguard-rebalance-api`](https://github.com/mcasey10/vanguard-rebalance-api)
- **Design reference:** Vanguard design tokens, sourced from live site analysis

---

## Running locally

The frontend requires the FastAPI backend to be running. Start both:

**1. Start the backend**
```bash
cd ../vanguard-rebalance-api
uvicorn main:app --reload
```

**2. Start the frontend**
```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL. Defaults to `http://localhost:8000` if not set. |

For deployment, set `NEXT_PUBLIC_API_URL` to the hosted backend URL (e.g. a Hugging Face Spaces endpoint).

---

## Related

- **Backend:** [vanguard-rebalance-api](https://github.com/mcasey10/vanguard-rebalance-api) — FastAPI, Python, lot-level tax calculation engine
- **Design artifacts:** [vanguard-ai-design-project](https://github.com/mcasey10/vanguard-ai-design-project) — Figma prototypes, wireframes, case study materials
