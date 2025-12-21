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

```mermaid
flowchart LR
    A[User Clicks<br/>Funding Rates] --> B[/funding route]
    B --> C[FundingArbitrage<br/>Component]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style C fill:#1a1a1a,stroke:#35c19f
```

### User Journey

```mermaid
sequenceDiagram
    participant User
    participant Page
    participant Wallet
    participant Server
    participant AI
    
    User->>Page: Visit /funding
    Page->>User: Show Connect Wallet Button
    
    User->>Page: Click Connect Wallet
    Page->>Wallet: Request Connection
    Wallet->>User: Approve Connection
    Wallet-->>Page: Connected Address
    Page->>User: Show Get Funding Rates Button
    
    User->>Page: Click Get Funding Rates
    Page->>Server: Request (no payment)
    Server-->>Page: 402 Payment Required
    Page->>Wallet: Create Payment Transaction
    Wallet->>User: Approve Payment
    Wallet-->>Page: Signed Transaction
    Page->>Server: Retry with X-PAYMENT
    
    Server->>Server: Validate Payment
    Server->>Server: Fetch Funding Rates
    Server->>AI: Generate Trading Recommendations
    AI-->>Server: Recommendations
    Server-->>Page: Return Data
    
    Page->>User: Display Results<br/>(BTC, ETH, SOL, BNB)<br/>with AI Recommendations
```

### Initial State
- **Hero Section**: Title and description
- **Wallet Connection**: "Connect Wallet" button (if not connected)
- **No Data**: Empty state until wallet connected and data fetched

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

```mermaid
flowchart LR
    A[User Clicks<br/>Yield Opportunities] --> B[/yield route]
    B --> C[YieldOpportunities<br/>Component]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style C fill:#1a1a1a,stroke:#35c19f
```

### User Journey

```mermaid
flowchart TD
    A[Visit /yield] --> B[View Available Assets]
    B --> C{Wallet<br/>Connected?}
    C -->|No| D[Connect Wallet]
    C -->|Yes| E[Set Filters<br/>Optional]
    D --> E
    E --> F{Select Asset?}
    F -->|Yes| G[Click Asset from List<br/>Auto-fills Input]
    F -->|No| H[Leave Empty]
    G --> I[Click Get Yield Opportunities]
    H --> I
    I --> J[Payment Prompt]
    J --> K[Approve Payment]
    K --> L[Fetching Data]
    L --> M{Asset<br/>Selected?}
    M -->|Yes| N[Asset-Specific Results<br/>Best Opportunity<br/>Alternatives]
    M -->|No| O[Top Opportunities<br/>Market Summary<br/>By Asset Section]
    
    style A fill:#35c19f,stroke:#35c19f,color:#000
    style J fill:#ffc107,stroke:#ffc107
    style N fill:#1a1a1a,stroke:#35c19f
    style O fill:#1a1a1a,stroke:#35c19f
```

### Initial State
- **Hero Section**: "DeFi Yield Opportunities" title
- **Available Assets List**: Displayed before fetching
- **Filter Controls**: Asset, Min APY, Max Risk
- **Wallet Connection**: Required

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

### User Journey Types

```mermaid
flowchart TD
    A[User Arrives] --> B{User Type}
    
    B -->|First-Time| C[First-Time User Journey]
    B -->|Returning| D[Returning User Journey]
    B -->|Power User| E[Power User Journey]
    
    C --> C1[View Homepage]
    C1 --> C2[Explore Features]
    C2 --> C3[Select Feature]
    C3 --> C4[Connect Wallet]
    C4 --> C5[Make Payment]
    C5 --> C6[View Results]
    C6 --> C7[Explore Other Features]
    
    D --> D1[Land on Page]
    D1 --> D2{Wallet<br/>Connected?}
    D2 -->|Yes| D3[Fetch Data]
    D2 -->|No| D4[Connect Wallet]
    D4 --> D3
    D3 --> D5[View Results]
    
    E --> E1[Direct Navigation]
    E1 --> E2[Use Filters/Search]
    E2 --> E3[Compare Assets]
    E3 --> E4[Use AI Recommendations]
    E4 --> E5[Explore Historical Data]
    
    style C fill:#35c19f,stroke:#35c19f,color:#000
    style D fill:#35c19f,stroke:#35c19f,color:#000
    style E fill:#35c19f,stroke:#35c19f,color:#000
```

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

