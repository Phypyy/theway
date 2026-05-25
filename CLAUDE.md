# Theway — Multiplayer Web Board Game

## Project Vision

Web-based multiplayer board game (2+ players). Blend of:
- **18xx** — stock market, company lifecycle, route building
- **Age of Steam** — goods delivery, demand/supply on map
- **18USA / 1817** — loan system (leveraged expansion, bankruptcy risk)

Goal: capture 18xx strategic depth but reduce paralysis by adding clear economic signals via demand/supply.

## Core Systems

### Stock Market & Companies
- Players buy/sell shares in companies (18xx-style float mechanics)
- Stock rounds alternate with operating rounds
- Company president controls operations

### Company Lifecycle: Minor → Major
- Minor companies open via **auction** (bid to become president)
- Minors can **merge** into existing major companies or **form** new majors
- Acquisition premium negotiated between players
- Inspired by: 1861, 1867, 1849

### Goods Delivery (Age of Steam layer) — **DECIDED**
- **3 goods types:** Grain (🌾) / Coal (⚫) / Manufactured Goods (📦)
- Production hexes generate goods each OR; cities consume via demand tokens
- **Demand slots per city type:**
  - Production hex: 0 demand, produces 2 goods/OR
  - Minor city: 2 slots × 1-2 goods types
  - Major city: 3 slots × 2 goods types
  - Port/off-board: 4 slots, accepts all types (export bonus revenue)
- Revenue = goods_value + (hexes × $10) + destination_bonus + specialized_bonus (all flat additive, no multipliers)

### Train Types — **DECIDED**
- **Hybrid: capacity-based + goods specialization**
- General trains (3 tiers):
  - Tier 1 (early): capacity 1 goods/run, range 3 hex
  - Tier 2 (mid): capacity 2 goods/run, range 5 hex
  - Tier 3 (late): capacity 3 goods/run, range 8 hex — Tier 1 obsoletes here
- Specialized trains (fewer stops, +50% revenue for matching goods type):
  - Grain Express: 2 stops, +50% grain revenue
  - Coal Hauler: 3 stops, +50% coal revenue
  - Freight: 4 stops, +50% manufactured goods revenue

### Tile Upgrade System — **DECIDED**
- **Simplified 3-tier** (not full 18xx 4-tier)
  - Basic: single track / curve — cheap, lay first
  - Advanced: junction / city pass-through — medium cost
  - Terminal: city upgrade tile — expensive, limited per city
    - Terminal placement → city demand slots +1
    - Directly ties track building to demand economy
- Upgrade must follow tier order (Basic → Advanced → Terminal)

### Demand & Supply Economy — **DECIDED**
- Each city has visible **demand token slots** per goods type (Brass-style, not sliding track)
- Delivering goods to matching city → consume token → revenue for company
- **Hybrid refill:** each SR, each city refills 1 token per empty slot (up to slot max)
- Cities with unserved demand accumulate tokens → higher revenue opportunity (catch-up signal)
- Coupling to stock price: **indirect** — demand affects revenue → revenue drives stock movement via standard 18xx mechanics

### Auction System — **DECIDED**
- Game start: private company or concession auctions
- Minor company openings: **ascending bid**
  - President proposes par value; others bid higher or pass
  - Pass → receive **priority token** (bid first in next auction)
  - Highest bidder becomes president; bid amount goes to company treasury
- **Minor company count: fixed 10 per game** regardless of player count (map scales instead)

### Loan System (18USA/1817-style) — **DECIDED**
- **Companies only** can borrow (no player-level loans)
- Loan unit: $100/loan — interest $10/loan/OR, paid before dividend
- **Limit: loans ≤ 3× (share price × shares outstanding)**
- Insolvency cascade:
  1. Company cannot pay interest → **Receivership**: auction presidency (highest bidder assumes debt)
  2. No bidder → **Nationalization**: state runs company (auto shortest-path route, 50% dividend)
  3. Nationalized company insolvent again → **Dissolution**: liquidate, shares worthless, tokens removed

## Map & Visual Design — DECIDED

### Theme: Southeast Asia (Industrial Era)
- Geographic zones:
  - **North**: mountains (highland, Golden Triangle) — Coal production, expensive terrain
  - **Central**: river valleys (Mekong, Chao Phraya, Irrawaddy) — Grain production, flat + river hexes
  - **Coastal**: delta cities, lowlands — Manufactured goods production, major cities
  - **South/edges**: off-board export connections

### Hex Grid
- **Pointy-top** orientation (rivers flow N-S naturally — Mekong, Chao Phraya, Irrawaddy)
- Cube coordinate system internally (D3 hex math)

### Map Parameters
- **Single fixed map ~100 hexes**, regions sealed off per player count
  - 2p: ~60 active hexes (seal northern mountain zone)
  - 3p: ~80 hexes (partially unseal north)
  - 4p: ~100 hexes (full map)
  - 5-6p: ~120 hexes (extend southern islands/coast)
- Sealed regions: visually greyed-out until unlocked by player count

### Hex Distribution (100 hex, 4p full map)

| Hex type | Count | Notes |
|----------|-------|-------|
| Major city | 5 | Bangkok, Yangon, Hanoi, Saigon, KL |
| Minor city | 14 | 10 home stations + 4 non-home |
| Production: Grain 🌾 | 7 | central river valleys |
| Production: Coal ⚫ | 5 | northern mountains |
| Production: Manufactured 📦 | 5 | coastal areas |
| Off-board connections | 5 | south + east + west + north edges |
| Mountain terrain | 18 | north + highland |
| River terrain | 12 | central corridors |
| Flat (buildable) | 29 | |
| **Total** | **100** | |

### Off-Board Connections
- Same system as cities — demand token slots, consume on delivery, refill per SR
- No special rules: off-board = city with no free track access (must build to reach)

| Connection | Direction | Slots | Accepts |
|-----------|-----------|-------|---------|
| Singapore | South | 4 | all goods |
| Hong Kong | East | 4 | all goods |
| Calcutta | West | 3 | all goods |
| Yunnan | North | 3 | all goods |

### Visual Style
- Reference: 18xx.games — clean, functional, readable
- Goal: more visual polish
  - Richer terrain colors, subtle gradients, city art
  - Company tokens: distinctive, colorful, legible
  - Track: clear tile art, smooth connections
  - Board state readable at a glance without tooltip hunting

## Tech Stack — DECIDED

### Architecture: Server-authoritative
- Server owns all game state + rules validation
- Client: render + input only (no game logic on client)
- Single source of truth prevents cheating on financial mechanics

### Frontend
- **React** + **TypeScript**
- **SVG** for map rendering (hex grid, track tiles, tokens, demand markers)
- **D3.js** for hex math/layout only — React renders SVG elements (D3 never touches DOM)

### Backend
- **Node.js** + **Fastify** + **TypeScript**
- Game logic as pure functions (easy unit testing)
- Monorepo with shared types package:
  ```
  /packages/shared   ← GameState, PlayerAction, CompanyState, DemandToken types
  /apps/frontend     ← React
  /apps/backend      ← Fastify
  ```

### Realtime
- **HTTP** for actions: `POST /game/:id/action` → validate → update state
- **WebSocket** (`@fastify/websocket`) for notifications: broadcast state update to all clients in room
- Reconnect: `GET /game/:id/state` → fetch current state via HTTP → resubscribe WebSocket
- Async play fully supported: offline players fetch state on return, no WebSocket dependency

### Database
- **PostgreSQL** for game persistence (game state, action log, player accounts)

### Tech Stack Summary

| Layer | Choice |
|-------|--------|
| Game logic | Server-authoritative |
| Map rendering | SVG + D3.js (math only) |
| Frontend | React + TypeScript |
| Backend | Node.js + Fastify + TypeScript |
| Realtime | HTTP actions + WebSocket notifications |
| DB | PostgreSQL |

## Design Decisions Log

| # | Question | Decision |
|---|---------|---------|
| Q1 | Delivery frequency | Every OR (embedded in route running); OR count driven by phase pacer |
| Q2 | Demand/supply → stock price | Indirect: demand → revenue → 18xx stock movement |
| Q3 | Minor company count | Fixed 10 per game; map scales to player count |
| Q4 | Loan limits | Company only; limit = 3× market cap; $100/loan, $10 interest/OR |
| Q5 | Bankruptcy outcome | Cascade: Receivership → Nationalization → Dissolution |
| Q6 | Map size | Single fixed map ~100 hex; sealed regions unlock per player count |

## Game Pacing — DECIDED

**Phase trigger (replaces 18xx train phase):**
- Track two counters visible on board:
  - **Demand consumed** (cumulative tokens delivered all game)
  - **Major companies formed** (minors merged/converted)
- New phase triggers when *either* counter hits threshold
- OR count per SR increases each phase (1 OR → 2 OR → 3 OR)
- Phase thresholds TBD during playtesting

## Design Decisions Log (Round 2)

| # | Question | Decision |
|---|---------|---------|
| Q7 | Auction style | Ascending bid + priority token for pass |
| Q8 | Demand slots | 3 goods types; fixed slots per city type |
| Q9 | Train types | Hybrid: capacity-based general + goods-specialized trains |
| Q10 | Tile upgrade | Simplified 3-tier; Terminal tile upgrades city demand slots |
| Q11 | OR action order | Embedded delivery (auto-consume demand tokens when train runs route) |
| Q12 | Stock market | Linear track + stacked tokens per price cell |
| Q13 | Minor dividends | Forced every OR; 50% president / 50% treasury; no stock price |
| Q14 | Tile laying cost | Terrain-based costs paid from company treasury |
| Q15 | Win condition | Gross wealth: cash + shares × stock price (loans not deducted) |
| Q16 | Minor → Major | Merger (2 minors, larger treasury = president, 5 shares) + Acquisition |
| Q17 | Minor entry | Drip by phase: 4 / 3 / 3 minors per phase |
| Q18 | Player order | SR: first to pass goes first next SR — OR: highest stock price operates first |

## OR Sequence — DECIDED

**Major company OR:**
1. Lay tile (max 1 tile) — cost paid from treasury
2. Place/upgrade station token (optional)
3. Run trains → auto-deliver goods along route → consume demand tokens → revenue
4. Dividend decision: pay out or withhold → stock price moves
5. Buy trains (optional)
6. Take loan (optional)

**Minor company OR:**
1. Lay tile (max 1 tile) — cost paid from minor treasury
2. Run route → deliver goods (embedded) → revenue
3. President receives 100% revenue directly
4. Buy train (optional)

**Tile laying costs:**
```
Terrain      Basic    Advanced   Terminal
Flat         $0       $20        $60
River        $20      $40        $80
Mountain     $40      $80        $120
```

## Minor Company Rules — DECIDED

- **No share trading** — minors only accessible via auction (not on stock market)
- **No stock price** — minors never appear on stock market track
- **Forced dividend every OR** — no withhold option
- **Revenue split:** 50% → president cash, 50% → company treasury
- Treasury accumulates naturally → funds train purchases and merge readiness

## Company Lifecycle: Minor → Major — DECIDED

**Path 1 — Merger (2 minors → 1 major):**
```
Trigger: 2 minor presidents agree to merge during SR

Share conversion:
  Larger treasury minor president  → 2 shares in major + becomes major president
  Smaller treasury minor president → 1 share in major

Major treasury = Minor A treasury + Minor B treasury
Major shares:   5 total (2 + 1 assigned + 2 IPO sold in next SR)
```

**Path 2 — Acquisition (major buys minor):**
```
Major company offers price to minor president during SR
Minor president accepts or refuses (no forced sale)
On acceptance: major receives minor treasury + trains + track rights
               minor president receives cash (negotiated price)
```

## Win Condition — DECIDED

```
Final score = personal cash + Σ(shares held × current stock price)
```
Loans not deducted — company loans already penalize via reduced revenue → lower dividends → stock price drops naturally through 18xx mechanics.

## Starting Setup — DECIDED

**Minor company entry (Drip by phase):**
```
Phase 1: minor 1-4 available for auction
Phase 2: minor 5-7 available (triggered by phase pacer)
Phase 3: minor 8-10 available (triggered by phase pacer)
```
- Each phase entry: auction opens for newly available minors
- Players without a minor get priority in auction

## Player Order — DECIDED

**Stock Round (SR):**
- First player to pass in previous SR → goes first next SR
- Creates timing tension: pass early = priority next round, but lose current actions

**Operating Round (OR):**
- Company with highest stock price operates first
- Tie: use token position on stock track (left = higher priority)
- Effect: strong companies (high dividend payers) get first tile lay + first demand delivery

## Revenue Formula — DECIDED

```
Revenue per goods delivered =
  goods_value + (hexes_traveled × $10) + destination_bonus + specialized_bonus

Goods value:
  Grain 🌾         $20
  Coal ⚫           $30
  Manufactured 📦   $40

Per hex traveled:  +$10/hex

Destination bonus:
  Minor city        +$0
  Major city        +$20
  Port/off-board    +$40

Specialized train bonus (flat, if goods type matches train type):
  Match             +$20
  No match          +$0
```

Example:
```
Coal Hauler → Coal → Major city, 4 hex: $30 + $40 + $20 + $20 = $110
General train → Grain → Port, 3 hex:   $20 + $30 + $40 + $0  = $90
```

## Open Design Questions

*(None — all core mechanics decided. Next phase: map design → project scaffold)*

## Reference Games

| Game | What to study |
|------|--------------|
| 18xx.games (platform) | UI/UX patterns, game flow |
| 1817 | Loan mechanics, short selling |
| 18USA | Loan system variant, merger rules |
| Age of Steam | Goods delivery, demand/supply tracks |
| 1861/1867 | Minor → Major conversion flow |
| 1849 | Small map, tight auction tension |

## Agents & Skills

- **Agent `mechanic-designer`**: game design consultation, balance, system integration
- **Agent `rules-writer`**: formalizing rules into clear player-facing language
- **Skill `/gamedesign`**: quick design session — presents open questions, suggests mechanics

## Project Status

Phase: **Early design** — mechanics definition, no code yet.
