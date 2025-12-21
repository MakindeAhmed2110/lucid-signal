# Lucid Signal - User Flow Documentation

## Overview

This document describes the user journey through Lucid Signal, from initial landing to using each feature.

---

## 1. Landing Page Flow

### Entry Point
```
User visits → Homepage (/) → Hero Section
```

### Homepage Experience

#### Visual Elements
1. **3D Animated Background**: Hero3D component with rotating geometric shapes
2. **Logo**: Lucid Signal logo in top-left
3. **Social Links**: X/Twitter and GitHub links in top-right
4. **Animated Title**: "Lucid Signal" with typing animation
5. **Description**: "Alpha Trading Signal Agent on Lucid"
6. **CTA Button**: "Explore Features" button

#### User Actions
- **Click "Explore Features"**: Opens feature cards overlay
- **Click Feature Card**: Navigates to respective page
- **Click Social Links**: Opens external links in new tab
- **Scroll**: Reveals additional content (if any)

### Feature Cards Overlay
- **Funding Rate Arbitrage**: Navigate to `/funding`
- **Memecoin Alerts**: Navigate to `/memecoin`
- **Yield Opportunities**: Navigate to `/yield`

---

## 2. Funding Rate Arbitrage Flow

### Entry
```
User clicks "Funding Rates" → /funding route → FundingArbitrage component
```

### Initial State
- **Hero Section**: Title and description
- **Wallet Connection**: "Connect Wallet" button (if not connected)
- **No Data**: Empty state until wallet connected and data fetched

### User Journey

#### Step 1: Connect Wallet
1. User clicks "Connect Wallet"
2. Wallet extension opens
3. User approves connection
4. Wallet address displayed
5. "Get Funding Rates" button appears

#### Step 2: Fetch Data
1. User clicks "Get Funding Rates"
2. Payment prompt appears (x402 protocol)
3. User approves payment transaction
4. Loading state: "Fetching..."
5. Data fetched from backend

#### Step 3: View Results
1. **All Assets Displayed**: BTC, ETH, SOL, BNB
2. **For Each Asset**:
   - Funding rates from all exchanges
   - Average rate and spread
   - Arbitrage opportunity indicator
   - Price analysis
   - AI trading recommendation
3. **AI Recommendation Card**:
   - LONG/SHORT recommendation
   - Confidence score
   - Reasoning
   - Key factors
   - Risk level
   - Leverage suggestion
   - Entry, target, stop loss prices
   - Watch out warnings

#### Step 4: Interact with Data
- **Expand/Collapse**: Asset details
- **View Historical**: Historical data charts
- **Copy Data**: Copy addresses or prices
- **External Links**: Links to exchanges

### Mobile Experience
- Responsive layout
- Stacked cards
- Touch-friendly interactions
- Optimized font sizes

---

## 3. Memecoin Alerts Flow

### Entry
```
User clicks "Memecoins" → /memecoin route → MemecoinAlerts component
```

### Initial State
- **Hero Section**: "Memecoins" title
- **Network Selector**: Solana, Ethereum, or All
- **Wallet Connection**: Required for fetching
- **Empty State**: No tokens displayed

### User Journey

#### Step 1: Connect Wallet
- Same as Funding Rates flow

#### Step 2: Select Network (Optional)
- Default: "All"
- Options: Solana, Ethereum, All
- Updates displayed tokens

#### Step 3: Fetch Data
1. User clicks "Get Memecoins"
2. Payment prompt
3. User approves
4. Loading state
5. Data fetched

#### Step 4: View Results

##### Trending Tokens Section
- **Top 30 Tokens**: Quality filtered tokens
- **Token Card**:
  - Symbol and name
  - Network badge
  - Price and changes (5m, 1h, 24h)
  - Volume and market cap
  - Liquidity
  - Risk level badge
  - AI analysis (if available)
  - Buy/sell ratio

##### New Listings Section
- **Top 15 New Listings**: Recently listed tokens
- Same card format as trending
- "NEW" badge indicator

#### Step 5: Search Token (Optional)
1. User enters token symbol or address
2. Clicks search
3. Payment prompt
4. Single token result with detailed AI analysis

### Mobile Experience
- Horizontal scroll for token cards
- Stacked sections
- Touch-friendly search

---

## 4. Yield Opportunities Flow

### Entry
```
User clicks "Yield Opportunities" → /yield route → YieldOpportunities component
```

### Initial State
- **Hero Section**: "DeFi Yield Opportunities" title
- **Available Assets List**: Displayed before fetching
- **Filter Controls**: Asset, Min APY, Max Risk
- **Wallet Connection**: Required

### User Journey

#### Step 1: View Available Assets
- **Stablecoins**: USDC, USDT, DAI, etc.
- **Ethereum Variants**: ETH, stETH, rETH, etc.
- **Bitcoin Variants**: WBTC, BTC, tBTC, etc.
- **Other Tokens**: AAVE, CRV, CVX, PENDLE
- **Click Asset**: Auto-fills asset input field

#### Step 2: Connect Wallet
- Same as other flows

#### Step 3: Set Filters (Optional)
- **Asset**: Type or select from list
- **Min APY**: Minimum yield percentage
- **Max Risk**: Low, Medium, High, or Any

#### Step 4: Fetch Data
1. User clicks "Get Yield Opportunities"
2. Payment prompt
3. User approves
4. Loading state
5. Data fetched

#### Step 5: View Results

##### If Specific Asset Selected
- **Asset Summary**:
  - Best APY
  - Best platform
  - Average APY
  - Total pools
- **Best Opportunity Card**:
  - Platform and asset
  - APY breakdown (base + reward)
  - TVL
  - Chain and type
  - Risk level
  - External link
- **Alternative Opportunities**: Other pools for same asset

##### If No Asset Selected (Top Opportunities)
- **Market Summary**:
  - Total TVL
  - Average APY
  - Top platform
  - Total pools
- **Top Opportunities List**: Highest APY opportunities
- **By Asset Section**: Grouped by asset

### Mobile Experience
- Collapsible sections
- Stacked filters
- Touch-friendly asset buttons

---

## 5. Payment Flow (x402 Protocol)

### Universal Payment Flow

#### Step 1: User Initiates Action
- Clicks any "Get..." button
- Wallet must be connected

#### Step 2: Payment Detection
- Frontend calls `invokeEntrypoint()`
- `wrapFetchWithPayment()` intercepts
- First request sent without payment

#### Step 3: Payment Required (402 Response)
- Server returns 402 status
- Payment requirements in response:
  - Amount
  - Token address
  - Recipient address

#### Step 4: Payment Creation
- Client creates payment transaction
- Signs with user's wallet
- Transaction includes payment details

#### Step 5: Payment Submission
- Client retries request with `X-PAYMENT` header
- Header contains payment transaction hash

#### Step 6: Payment Validation
- Server validates payment
- Checks transaction on blockchain
- Verifies amount and recipient

#### Step 7: Request Processing
- If valid: Process request and return data
- If invalid: Return error

### User Experience
- **Seamless**: Most users don't see payment details
- **Transparent**: Payment shown in wallet extension
- **Fast**: Payment and data fetch happen together

---

## 6. Error Handling Flow

### Error Scenarios

#### Wallet Not Connected
- **Display**: "Connect Wallet" button
- **Action**: User must connect before proceeding

#### Payment Failed
- **Display**: Error message
- **Action**: User can retry

#### API Error
- **Display**: User-friendly error message
- **Action**: User can retry or adjust filters

#### Network Error
- **Display**: Connection error
- **Action**: Check internet connection

#### No Data Found
- **Display**: "No results found" message
- **Action**: Adjust filters or try different parameters

---

## 7. Navigation Flow

### Main Navigation
- **Home**: Returns to landing page
- **Funding Rates**: Navigate to funding page
- **Memecoins**: Navigate to memecoin page
- **Yield Opportunities**: Navigate to yield page

### Mobile Navigation
- **Hamburger Menu**: Opens full-screen overlay
- **Menu Items**: Same as desktop
- **Close**: Click outside or close button

### Route Changes
- **Smooth Transitions**: React Router handles navigation
- **State Preservation**: Component state maintained
- **Scroll Reset**: Page scrolls to top on navigation

---

## 8. User Journey Summary

### First-Time User
1. Lands on homepage
2. Views hero section
3. Clicks "Explore Features"
4. Selects a feature
5. Connects wallet
6. Makes first payment
7. Views results
8. Explores other features

### Returning User
1. Lands on homepage or direct feature page
2. Wallet already connected (if remembered)
3. Selects feature
4. Fetches data
5. Views results

### Power User
1. Direct navigation to specific feature
2. Uses filters and search
3. Compares multiple assets
4. Uses AI recommendations
5. Explores historical data

---

## 9. Accessibility Considerations

### Keyboard Navigation
- All interactive elements keyboard accessible
- Tab order logical
- Focus indicators visible

### Screen Readers
- Semantic HTML elements
- ARIA labels where needed
- Alt text for images

### Mobile Accessibility
- Touch targets minimum 44x44px
- Text readable without zoom
- Color contrast meets WCAG standards

---

## 10. Performance Considerations

### Loading States
- Clear loading indicators
- Skeleton screens for better UX
- Progress feedback

### Caching
- Asset lists cached
- Reduces API calls
- Faster subsequent loads

### Optimization
- Lazy loading of components
- Code splitting
- Optimized images and assets
