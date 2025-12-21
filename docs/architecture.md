# Lucid Signal - Architecture Documentation

## Overview

Lucid Signal is an Alpha Trading Signal Agent built on the Lucid Dreams platform. It provides real-time trading signals for funding rate arbitrage, memecoin alerts, and DeFi yield opportunities, powered by AI analysis.

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph Client["Client (React Router)"]
        Home["Home Page"]
        Funding["Funding Rates"]
        Memecoins["Memecoins"]
        Yield["Yield Opportunities"]
        Wallet["Wallet Integration<br/>(x402 Payment)"]
    end
    
    subgraph Server["Agent Server (AgentKit)"]
        Entrypoints["Entrypoint Handlers"]
        Services["Service Layer"]
        AI["AI Integration<br/>(OpenRouter)"]
        
        Entrypoints --> Services
        Services --> AI
    end
    
    subgraph APIs["External Data Sources"]
        Hyperliquid["Hyperliquid API"]
        Paradex["Paradex API"]
        Binance["Binance Futures API"]
        Extended["Extended Exchange API"]
        Pyth["Pyth Network<br/>(Hermes)"]
        DexScreener["DexScreener API"]
        Jupiter["Jupiter API"]
        CoinGecko["CoinGecko API"]
        DeFiLlama["DeFi Llama<br/>Yields API"]
    end
    
    Client -->|"HTTP/REST API<br/>(x402 Payment Protocol)"| Server
    Server --> APIs
    
    style Client fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
    style Server fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
    style APIs fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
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

```mermaid
graph TB
    subgraph Routes["Route Components"]
        Home["home.tsx<br/>Landing Page"]
        Funding["funding.tsx<br/>Funding Rates"]
        Memecoin["memecoin.tsx<br/>Memecoins"]
        Yield["yield.tsx<br/>Yield Opportunities"]
    end
    
    subgraph Core["Core Components"]
        Nav["Navigation.tsx<br/>Main Navigation"]
        Hero3D["Hero3D.tsx<br/>3D Background"]
        FundingComp["FundingArbitrage.tsx<br/>Signals Display"]
        MemecoinComp["MemecoinAlerts.tsx<br/>Token Alerts"]
        YieldComp["YieldOpportunities.tsx<br/>Yield Display"]
    end
    
    subgraph Shared["Shared Components"]
        Wallet["useWallet Hook<br/>Wallet Integration"]
        API["api.ts<br/>x402 Payment"]
    end
    
    Home --> Hero3D
    Home --> Nav
    Funding --> FundingComp
    Funding --> Nav
    Memecoin --> MemecoinComp
    Memecoin --> Nav
    Yield --> YieldComp
    Yield --> Nav
    
    FundingComp --> Wallet
    MemecoinComp --> Wallet
    YieldComp --> Wallet
    
    FundingComp --> API
    MemecoinComp --> API
    YieldComp --> API
    
    style Routes fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
    style Core fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
    style Shared fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
```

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

```mermaid
graph LR
    subgraph Services["Service Layer"]
        FundingSvc["fundingRates.ts<br/>• Fetch rates<br/>• Price analysis<br/>• Arbitrage calc"]
        MemecoinSvc["memecoins.ts<br/>• Trending tokens<br/>• New listings<br/>• AI analysis"]
        YieldSvc["yieldCurves.ts<br/>• Yield opportunities<br/>• Asset organization<br/>• Caching"]
    end
    
    subgraph Entrypoints["Entrypoint Handlers"]
        FundingEP["funding-rates"]
        MemecoinEP["memecoin-alerts"]
        YieldEP["yield-opportunities"]
    end
    
    FundingEP --> FundingSvc
    MemecoinEP --> MemecoinSvc
    YieldEP --> YieldSvc
    
    style Services fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
    style Entrypoints fill:#1a1a1a,stroke:#35c19f,stroke-width:2px
```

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

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant Wallet
    participant Server
    participant Service
    participant ExternalAPI
    participant AI
    
    User->>Client: Connect Wallet
    Client->>Wallet: Request Connection
    Wallet-->>Client: Connected
    
    User->>Client: Trigger Action (e.g., Get Yield Opportunities)
    Client->>Client: invokeEntrypoint()
    Client->>Client: wrapFetchWithPayment()
    Client->>Server: Request (no payment)
    Server-->>Client: 402 Payment Required
    
    Client->>Wallet: Create Payment Transaction
    Wallet->>Wallet: Sign Transaction
    Wallet-->>Client: Signed Transaction
    
    Client->>Server: Retry Request (X-PAYMENT header)
    Server->>Server: Validate Payment
    Server->>Service: Process Request
    Service->>ExternalAPI: Fetch Data
    ExternalAPI-->>Service: Return Data
    Service->>AI: Generate Analysis (if needed)
    AI-->>Service: Analysis Result
    Service-->>Server: Processed Data
    Server-->>Client: Response
    Client->>Client: Display Results
    Client-->>User: Show Data
```

### Payment Flow (x402 Protocol)

```mermaid
flowchart TD
    A[Client Request] --> B{Payment<br/>Required?}
    B -->|No| C[Process Request]
    B -->|Yes| D[Server Returns 402]
    D --> E[Client Creates<br/>Payment Transaction]
    E --> F[Client Signs<br/>with Wallet]
    F --> G[Client Retries with<br/>X-PAYMENT Header]
    G --> H{Payment<br/>Valid?}
    H -->|No| I[Return Error]
    H -->|Yes| C
    C --> J[Return Response]
    
    style A fill:#1a1a1a,stroke:#35c19f
    style D fill:#ff6b6b,stroke:#ff6b6b
    style H fill:#ffc107,stroke:#ffc107
    style J fill:#35c19f,stroke:#35c19f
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
