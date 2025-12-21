# Lucid Signal - Architecture Documentation

## Overview

Lucid Signal is an Alpha Trading Signal Agent built on the Lucid Dreams platform. It provides real-time trading signals for funding rate arbitrage, memecoin alerts, and DeFi yield opportunities, powered by AI analysis.

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (React Router)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Home Page  │  │  Funding     │  │  Memecoins   │       │
│  │              │  │  Rates       │  │              │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌──────────────┐  ┌──────────────────────────────────┐     │
│  │   Yield      │  │      Wallet Integration          │     │
│  │ Opportunities│  │      (x402 Payment Handling)      │     │
│  └──────────────┘  └──────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST API
                            │ (x402 Payment Protocol)
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              Agent Server (AgentKit)                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Entrypoint Handlers                      │  │
│  │  • funding-rates                                     │  │
│  │  • memecoin-alerts                                   │  │
│  │  • yield-opportunities                               │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Service Layer                            │  │
│  │  • fundingRates.ts                                   │  │
│  │  • memecoins.ts                                      │  │
│  │  • yieldCurves.ts                                    │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              AI Integration (OpenRouter)              │  │
│  │  • Trading Recommendations                           │  │
│  │  • Memecoin Analysis                                 │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ API Calls
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              External Data Sources                          │
│  • Hyperliquid API                                          │
│  • Paradex API                                              │
│  • Binance Futures API                                      │
│  • Extended Exchange API                                    │
│  • Pyth Network (Hermes)                                    │
│  • DexScreener API                                          │
│  • Jupiter API                                              │
│  • CoinGecko API                                            │
│  • DeFi Llama Yields API                                    │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
- **Framework**: React Router v7
- **Language**: TypeScript
- **Styling**: Inline styles with CSS-in-JS approach
- **3D Graphics**: Three.js (via Hero3D component)
- **Wallet Integration**: viem (WalletClient)
- **Payment Protocol**: x402-fetch for client-side payments

### Backend
- **Framework**: AgentKit (Lucid Dreams)
- **Language**: TypeScript
- **Runtime**: Bun
- **Payment System**: x402 payment protocol
- **AI Integration**: OpenRouter (OpenAI GPT-4o)

### Infrastructure
- **Deployment**: Cloudflare Workers (via AgentKit)
- **Payment Network**: Base (Ethereum L2)
- **CORS**: Configured for cross-origin requests

## Component Architecture

### Frontend Components

#### Core Components
- **Navigation.tsx**: Main navigation bar with mobile menu
- **Hero3D.tsx**: 3D animated background for homepage
- **FundingArbitrage.tsx**: Funding rate arbitrage signals display
- **MemecoinAlerts.tsx**: Memecoin alerts and trending tokens
- **YieldOpportunities.tsx**: DeFi yield opportunities display

#### Route Components
- **home.tsx**: Landing page with feature overview
- **funding.tsx**: Funding rates route
- **memecoin.tsx**: Memecoins route
- **yield.tsx**: Yield opportunities route

### Backend Services

#### Service Layer
1. **fundingRates.ts**
   - Fetches funding rates from multiple exchanges
   - Performs price analysis using Pyth Network
   - Calculates arbitrage opportunities
   - Generates historical data analysis

2. **memecoins.ts**
   - Fetches trending tokens from DexScreener
   - Detects new listings
   - Analyzes token metrics (volume, liquidity, price changes)
   - Generates AI-powered token analysis

3. **yieldCurves.ts**
   - Fetches yield opportunities from DeFi Llama
   - Organizes opportunities by asset
   - Filters by APY, risk level, and platform
   - Caches asset previews

## Data Flow

### Request Flow
1. User connects wallet (client-side)
2. User triggers action (e.g., "Get Yield Opportunities")
3. Frontend calls `invokeEntrypoint()` with wallet client
4. `wrapFetchWithPayment()` intercepts request
5. If no payment: Server returns 402 with payment requirements
6. Client creates and signs payment transaction
7. Client retries request with `X-PAYMENT` header
8. Server validates payment and processes request
9. Server calls appropriate service
10. Service fetches data from external APIs
11. AI analysis is generated (if applicable)
12. Response is returned to client
13. Client displays results

### Payment Flow (x402 Protocol)
```
Client Request → Server (402 Payment Required)
                ↓
Client Creates Payment Transaction
                ↓
Client Signs with Wallet
                ↓
Client Retries with X-PAYMENT Header
                ↓
Server Validates Payment
                ↓
Server Processes Request
```

## State Management

### Frontend State
- **Local Component State**: React hooks (`useState`, `useEffect`)
- **Wallet State**: Custom hook (`useWallet`)
- **No Global State**: Each component manages its own state

### Backend State
- **Caching**: In-memory caching for asset previews (5-minute TTL)
- **No Persistent State**: Stateless architecture

## Security

### Payment Security
- Payments handled client-side with wallet signatures
- Server validates payment transactions
- No private keys stored on server

### API Security
- CORS configured for specific origins
- Rate limiting handled by external APIs
- Error handling prevents information leakage

### Data Validation
- Zod schemas for input validation
- TypeScript for type safety
- Runtime validation on all entrypoints

## Performance Optimizations

### Frontend
- Code splitting via React Router
- Lazy loading of heavy components
- Responsive design with mobile-first approach
- Optimized 3D rendering

### Backend
- Caching for frequently accessed data
- Parallel API calls where possible
- Batch processing for AI analysis
- Efficient data filtering and sorting

## Deployment

### Build Process
1. Frontend: `npm run build` (React Router build)
2. Backend: Bundled by AgentKit
3. Assets: Optimized and minified

### Environment Variables
- `PAY_TO`: Ethereum address for payments
- `OPENROUTER_API_KEY`: AI service API key
- `FACILITATOR_URL`: Payment facilitator URL
- `NETWORK`: Blockchain network (default: 'base')
- `DEFAULT_PRICE`: Default payment price
- `OPENROUTER_MODEL`: AI model to use

## Error Handling

### Frontend
- Try-catch blocks in async functions
- Error state management
- User-friendly error messages
- Console logging for debugging

### Backend
- Comprehensive error catching
- Structured error responses
- Fallback mechanisms for API failures
- Graceful degradation

## Future Enhancements

- Real-time WebSocket connections
- Advanced caching strategies
- Database for historical data
- User preferences and saved searches
- Notification system
- Portfolio tracking
