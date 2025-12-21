# Lucid Signal - Data Sources Documentation

## Overview

Lucid Signal aggregates data from multiple external APIs to provide comprehensive trading signals and DeFi opportunities. This document details all data sources, their purposes, and integration methods.

---

## 1. Funding Rate Data Sources

### Hyperliquid API

**Purpose**: Fetch funding rates for perpetual futures contracts

**Endpoint**: `https://api.hyperliquid.xyz/info`

**Method**: POST

**Data Retrieved**:
- Funding rates for BTC, ETH, SOL, BNB
- Next funding time
- Mark price
- Index price
- Open interest

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Usage**: Primary source for Hyperliquid exchange funding rates

---

### Paradex API

**Purpose**: Fetch funding rates from Paradex (Starknet-based exchange)

**Endpoint**: `https://api.paradex.trade/v1/markets`

**Method**: GET

**Data Retrieved**:
- Funding rates
- Market information
- Perpetual contract details

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Usage**: Secondary source for funding rate arbitrage opportunities

---

### Binance Futures API

**Purpose**: Fetch funding rates from Binance Futures

**Endpoint**: `https://fapi.binance.com/fapi/v1/premiumIndex`

**Method**: GET

**Data Retrieved**:
- Funding rates
- Mark price
- Next funding time
- Last funding rate

**Rate Limits**: 
- Weight: 1 per request
- Rate limit: 1200 requests per minute

**Authentication**: None required for public endpoints

**Response Format**: JSON

**Usage**: Major centralized exchange data for comparison

---

### Extended Exchange API

**Purpose**: Fetch funding rates from Extended Exchange

**Endpoint**: `https://api.extended.exchange/v1/funding-rates`

**Method**: GET

**Data Retrieved**:
- Funding rates
- Market data
- Contract specifications

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Usage**: Additional exchange for arbitrage opportunities

---

### Pyth Network (Hermes API)

**Purpose**: Real-time price feeds for technical analysis

**Endpoint**: `https://hermes.pyth.network/v2/updates/price/latest`

**Method**: GET

**Data Retrieved**:
- Current price
- Price confidence interval
- EMA (Exponential Moving Average) price
- Publish timestamp

**Price Feed IDs**:
- BTC-USD: `0xf9c0172ba10dfa4d19088d94f5bf61d3b54d5bd7483a322a982e1373ee8ea31b`
- ETH-USD: `0xca80ba6dc32e08d06f1aa886011eed1d77c77be9eb761cc10d72b7d0a2fd57a6`
- SOL-USD: `0xfe650f0367d4a7ef9815a593ea15d36593f0643aaaf0149bb04be67ab851decd`
- BNB-USD: `0xecf553770d9b10965f8fb64771e93f5690a182edc32be4a3236e0caaa6e0581a`

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Usage**: 
- Real-time price data
- EMA calculations
- Price trend analysis
- Multi-timeframe price data

---

## 2. Memecoin Data Sources

### DexScreener API

**Purpose**: Primary source for memecoin data on Solana and Ethereum

**Endpoints**:
- Search: `https://api.dexscreener.com/latest/dex/search?q={query}`
- Token pairs: `https://api.dexscreener.com/latest/dex/tokens/{tokenAddress}`

**Method**: GET

**Data Retrieved**:
- Token pairs
- Price information
- Volume (24h, 1h, 5m)
- Price changes
- Liquidity
- Market cap
- FDV (Fully Diluted Valuation)
- Transaction counts (buys/sells)
- Pair creation time

**Rate Limits**: 
- Free tier: 300 requests/minute
- Paid tiers available

**Authentication**: None required for public endpoints

**Response Format**: JSON

**Usage**:
- Trending token discovery
- New listing detection
- Token search functionality
- Price and volume metrics

**Search Queries Used**:
- `search?q=solana` - Solana tokens
- `search?q=ethereum` - Ethereum tokens
- `search?q=trending` - Trending tokens
- `search?q=new solana` - New Solana listings
- `search?q=new ethereum` - New Ethereum listings

---

### Jupiter API

**Purpose**: Fallback price data for Solana tokens

**Endpoint**: `https://price.jup.ag/v4/price`

**Method**: GET

**Data Retrieved**:
- Token prices
- Price confidence
- Timestamp

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Usage**: Secondary price source when DexScreener data unavailable

---

### CoinGecko API

**Purpose**: Additional market data and metadata

**Endpoint**: `https://api.coingecko.com/api/v3/`

**Method**: GET

**Data Retrieved**:
- Token metadata
- Market data
- Historical prices

**Rate Limits**:
- Free tier: 10-50 calls/minute
- Paid tiers available

**Authentication**: API key recommended (optional)

**Response Format**: JSON

**Usage**: Supplementary data for token information

---

## 3. Yield Opportunities Data Sources

### DeFi Llama Yields API

**Purpose**: Comprehensive DeFi yield opportunity data

**Endpoint**: `https://yields.llama.fi/pools`

**Method**: GET

**Data Retrieved**:
- Pool information
- APY (Annual Percentage Yield)
- Base APY
- Reward APY
- TVL (Total Value Locked)
- Platform/protocol information
- Chain information
- Asset symbols
- Pool URLs
- Risk predictions (if available)

**Rate Limits**: Not publicly documented

**Authentication**: None required

**Response Format**: JSON

**Supported Platforms**:
- **Aave**: Lending protocol
- **Curve**: Liquidity pools
- **Pendle**: Yield trading

**Data Filtering**:
- Minimum TVL: $50,000
- Minimum APY: > 0%
- Platform filtering: Aave, Curve, Pendle only

**Usage**:
- Yield opportunity discovery
- Asset-based organization
- Platform comparison
- Risk assessment

---

## 4. AI Data Sources

### OpenRouter API

**Purpose**: AI-powered analysis and recommendations

**Endpoint**: `https://openrouter.ai/api/v1/chat/completions`

**Method**: POST

**Models Used**:
- **GPT-4o**: Trading recommendations (funding rates)
- **GPT-4o-mini**: Memecoin analysis

**Data Sent**:
- Market data
- Price analysis
- Funding rates
- Token metrics
- Historical data

**Data Received**:
- Trading recommendations
- Token sentiment analysis
- Risk assessments
- Confidence scores
- Reasoning explanations

**Rate Limits**: Based on API plan

**Authentication**: API key required (`OPENROUTER_API_KEY`)

**Response Format**: JSON

**Usage**:
- Generate trading recommendations
- Analyze memecoin opportunities
- Provide risk assessments
- Generate trading parameters

---

## 5. Data Processing

### Data Aggregation

#### Funding Rates

```mermaid
flowchart TD
    A[Fetch Funding Rates] --> B[Parallel API Calls]
    B --> C1[Hyperliquid]
    B --> C2[Paradex]
    B --> C3[Binance]
    B --> C4[Extended]
    
    C1 --> D[Normalize Data Format]
    C2 --> D
    C3 --> D
    C4 --> D
    
    D --> E[Calculate Averages & Spreads]
    E --> F[Identify Arbitrage Opportunities]
    F --> G[Fetch Price Data from Pyth]
    G --> H[Perform Technical Analysis]
    H --> I[Generate AI Recommendations]
    I --> J[Return Results]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style J fill:#1a1a1a,stroke:#35c19f
```

#### Memecoins

```mermaid
flowchart TD
    A[Fetch Memecoins] --> B[Multiple DexScreener Queries]
    B --> C1[Search: solana]
    B --> C2[Search: ethereum]
    B --> C3[Search: trending]
    B --> C4[Search: new listings]
    
    C1 --> D[Combine Results]
    C2 --> D
    C3 --> D
    C4 --> D
    
    D --> E[Deduplicate by Address]
    E --> F[Filter by Quality Criteria]
    F --> G[Calculate Risk Levels]
    G --> H[Detect New Listings]
    H --> I[Generate AI Analysis<br/>Batched]
    I --> J[Return Results]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style J fill:#1a1a1a,stroke:#35c19f
```

#### Yield Opportunities

```mermaid
flowchart TD
    A[Fetch Yield Opportunities] --> B[DeFi Llama API]
    B --> C[Filter by Platform<br/>Aave, Curve, Pendle]
    C --> D[Filter by Min TVL & APY]
    D --> E[Normalize Asset Names]
    E --> F[Group by Asset]
    F --> G[Sort by APY]
    G --> H[Calculate Risk Levels]
    H --> I[Cache Asset Previews]
    I --> J[Return Results]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style J fill:#1a1a1a,stroke:#35c19f
```

### Data Caching

#### Asset Previews (Yield Opportunities)
- **Cache Duration**: 5 minutes
- **Cache Key**: Asset preview list
- **Invalidation**: Time-based (TTL)

#### Historical Data
- **Storage**: In-memory during request
- **No Persistent Cache**: Fresh data each request

### Data Normalization

#### Asset Names
- Normalize variations (WETH → ETH, wstETH → stETH)
- Handle case differences
- Map aliases to standard names

#### Price Data
- Convert to USD
- Handle decimals
- Normalize timestamps

#### Risk Levels
- Calculate based on TVL, volume, liquidity
- Map to standardized levels (low, medium, high, extreme)

---

## 6. Error Handling

### API Failures

#### Retry Logic
- **Max Retries**: 3 attempts
- **Backoff**: Exponential backoff
- **Timeout**: 30 seconds per request

#### Fallback Mechanisms
- **Primary → Secondary**: If primary API fails, try secondary
- **Partial Data**: Return available data if some sources fail
- **Graceful Degradation**: Continue with reduced functionality

#### Error Responses
- **User-Friendly Messages**: Clear error descriptions
- **Logging**: Server-side error logging
- **No Sensitive Data**: Don't expose API keys or internal errors

---

## 7. Rate Limiting

### Client-Side
- **Request Throttling**: Prevent rapid successive requests
- **User Feedback**: Show loading states
- **Error Messages**: Clear rate limit errors

### Server-Side
- **API Rate Limits**: Respect external API limits
- **Batching**: Batch requests where possible
- **Caching**: Reduce API calls with caching

---

## 8. Data Privacy

### User Data
- **No Storage**: No user data stored
- **Wallet Address**: Only displayed, not stored
- **Payment Transactions**: Handled by blockchain

### API Data
- **No Caching of User Data**: Only public market data cached
- **No Personalization**: No user-specific data collection

---

## 9. Data Freshness

### Real-Time Data
- **Funding Rates**: Fetched on-demand
- **Prices**: Real-time from Pyth Network
- **Memecoins**: Fetched on-demand

### Cached Data
- **Asset Previews**: 5-minute cache
- **Historical Data**: Fetched fresh each time

---

## 10. Future Data Sources

### Planned Integrations
- **More Exchanges**: Additional perpetual futures exchanges
- **More DeFi Protocols**: Additional yield sources
- **On-Chain Data**: Direct blockchain queries
- **Social Sentiment**: Twitter/Reddit sentiment analysis
- **News Aggregation**: Crypto news feeds

### Data Enhancements
- **Historical Database**: Store historical data
- **Analytics**: Advanced analytics and insights
- **Predictions**: ML-based predictions
- **Alerts**: Real-time alert system

