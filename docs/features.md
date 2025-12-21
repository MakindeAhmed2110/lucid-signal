# Lucid Signal - Features Documentation

## Overview

Lucid Signal provides three main features for cryptocurrency traders and DeFi users:

1. **Funding Rate Arbitrage Signals**
2. **Memecoin Alerts**
3. **Yield Opportunities**

---

## 1. Funding Rate Arbitrage Signals

### Description
Identifies arbitrage opportunities across multiple perpetual futures exchanges by analyzing funding rates, price movements, and market sentiment.

### Key Features

#### Multi-Exchange Support
- **Hyperliquid**: Decentralized perpetual futures exchange
- **Paradex**: Perpetual futures on Starknet
- **Binance Futures**: Centralized exchange
- **Extended Exchange**: Perpetual futures platform

#### Supported Assets
- BTC-USD
- ETH-USD
- SOL-USD
- BNB-USD

#### Data Points
- **Funding Rates**: Real-time funding rates from all exchanges
- **Average Rate**: Weighted average across exchanges
- **Spread**: Difference between highest and lowest rates
- **Arbitrage Opportunity**: Boolean flag indicating profitable opportunities

#### Price Analysis
- **Current Price**: Real-time price from Pyth Network
- **EMA Price**: Exponential moving average
- **Price Trends**: 1h, 4h, 1d, 3d, 7d timeframes
- **Volatility**: Price volatility metrics
- **Multi-Timeframe Analysis**: Price action across multiple timeframes
- **Pattern Recognition**: Automated pattern detection
- **Price Forecasting**: Short, medium, and long-term forecasts
- **Support/Resistance Levels**: Key price levels

#### Historical Data
- Historical funding rates
- Open interest trends
- Price correlation analysis

#### AI Trading Recommendations
- **Recommendation**: LONG or SHORT (never neutral)
- **Confidence**: 0.0-1.0 score
- **Reasoning**: Comprehensive analysis explanation
- **Key Factors**: Multi-timeframe, patterns, forecasts, funding rates
- **Risk Level**: Low, medium, or high
- **Leverage**: Suggested leverage (2x-20x)
- **Entry Price**: Recommended entry point
- **Target Price**: Profit target
- **Stop Loss**: Risk management level
- **Watch Out**: Risk factors and warnings

### User Interface
- Real-time funding rate display
- Color-coded arbitrage opportunities
- Interactive charts and graphs
- AI recommendation cards
- Historical data visualization

---

## 2. Memecoin Alerts

### Description
Discovers trending memecoins and new token listings on Solana and Ethereum networks, with AI-powered analysis to help identify tokens worth buying.

### Key Features

#### Network Support
- **Solana**: Solana-based tokens
- **Ethereum**: Ethereum-based tokens
- **All Networks**: Combined view

#### Token Discovery
- **Trending Tokens**: Tokens with high volume and momentum
- **New Listings**: Recently listed tokens (within 3 days)
- **Quality Filtering**: Filters out low-liquidity and high-risk tokens

#### Token Metrics
- **Price**: Current token price
- **Price Changes**: 5m, 1h, 24h price changes
- **Volume**: 24-hour trading volume
- **Market Cap**: Fully diluted market cap
- **Liquidity**: Available liquidity
- **Transactions**: Buy/sell ratio (24h)
- **Risk Level**: Low, medium, high, or extreme

#### Quality Criteria
- Minimum liquidity: $25,000
- Minimum volume: $5,000 (trending), $1,000 (new listings)
- Positive price momentum
- High volume-to-liquidity ratio

#### AI Analysis
- **Sentiment**: Bullish, bearish, or neutral
- **Score**: 0-100 rating
- **Summary**: Short 1-2 sentence analysis
- **Key Factors**: Important metrics and indicators
- **Buy Signal**: Boolean recommendation

#### Token Search
- Search by symbol or contract address
- Returns detailed token information
- Includes AI analysis for searched tokens

### User Interface
- Token cards with key metrics
- AI analysis badges
- Risk level indicators
- Network filters
- Search functionality
- Responsive grid layout

---

## 3. Yield Opportunities

### Description
Finds the best DeFi yield opportunities across Aave, Curve, and Pendle, organized by asset with APY and risk level information.

### Key Features

#### Platform Support
- **Aave**: Lending protocol
- **Curve**: Liquidity pools
- **Pendle**: Yield trading

#### Asset Categories
- **Stablecoins**: USDC, USDT, DAI, FRAX, crvUSD, GHO, LUSD, USDe, sUSDe
- **Ethereum Variants**: ETH, WETH, stETH, wstETH, rETH, cbETH, frxETH, eETH, weETH
- **Bitcoin Variants**: WBTC, BTC, tBTC, sBTC
- **Other Tokens**: AAVE, CRV, CVX, PENDLE

#### Opportunity Metrics
- **APY**: Annual percentage yield
- **Base APY**: Base yield without rewards
- **Reward APY**: Additional reward yield
- **TVL**: Total value locked
- **Risk Level**: Low, medium, or high
- **Type**: Lending, liquidity, staking, or yield trading
- **Chain**: Blockchain network

#### Filtering Options
- **Asset**: Filter by specific asset
- **Min APY**: Minimum yield threshold
- **Max Risk**: Maximum risk level
- **Limit**: Number of results

#### Data Organization
- **By Asset**: Best opportunities per asset
- **Top Opportunities**: Highest APY across all assets
- **By Platform**: Opportunities grouped by protocol
- **Summary Statistics**: Total TVL, average APY, top platform

#### Available Assets List
- Pre-fetch list of available assets
- Organized by category
- Clickable assets to auto-fill search
- Visual categorization with icons

### User Interface
- Asset category tabs
- Opportunity cards with details
- Summary statistics
- Filter controls
- Platform badges
- Risk level indicators
- Responsive design

---

## Common Features Across All Modules

### Wallet Integration
- **Connection**: Connect Ethereum-compatible wallet
- **Payment**: Automatic payment handling via x402 protocol
- **Address Display**: Shows connected wallet address

### AI Integration
- **OpenRouter**: AI service provider
- **GPT-4o**: Primary model for trading recommendations
- **GPT-4o-mini**: Secondary model for memecoin analysis
- **Custom Prompts**: Tailored prompts for each use case

### Responsive Design
- **Mobile-First**: Optimized for mobile devices
- **Desktop**: Enhanced experience on larger screens
- **Tablet**: Adaptive layout for tablets

### Error Handling
- **User-Friendly Messages**: Clear error descriptions
- **Retry Mechanisms**: Automatic retry on failures
- **Fallback Data**: Graceful degradation

### Performance
- **Caching**: In-memory caching for frequently accessed data
- **Lazy Loading**: Components loaded on demand
- **Optimized Queries**: Efficient API calls

### Security
- **Client-Side Payments**: Wallet-based payment signing
- **No Private Keys**: Server never stores private keys
- **CORS Protection**: Configured cross-origin policies

---

## Feature Roadmap

### Planned Enhancements
- Real-time notifications
- Portfolio tracking
- Historical performance analysis
- Custom alerts
- Social features (sharing signals)
- Advanced filtering options
- Export functionality
- API access for developers

