# MTN SHINE Rewards - NEAR Kit Implementation

A blockchain-based employee rewards system built with Next.js 16 and NEAR Protocol, allowing MTN to recognize and reward employees with SHINE tokens that can be redeemed for real-world rewards.

## Project Status

**Milestone 1: Project Setup + Smart Contract** ✅ Complete
**Milestone 2: Basic Wallet Connection** ✅ Complete
**Milestone 3: Employee Dashboard UI** ✅ Complete
**Milestone 4: Admin Portal** ✅ Complete
**Milestone 5: Integration & Polish** ✅ Complete

- Next.js 16 project with App Router
- Smart contract implemented
- Build scripts configured
- Employee dashboard with balance, rewards, history, and leaderboard
- Admin portal with minting and management
- Rate limiting protection and error handling
- Ready for production deployment

## Technology Stack

- **Frontend:** Next.js 16 (App Router), React 18, TypeScript, Tailwind CSS
- **Blockchain:** NEAR Protocol
- **Smart Contract:** near-sdk-js (TypeScript)
- **Wallet:** NEAR Wallet Selector (to be integrated in Milestone 2)

## Project Structure

```
mtn-shine-poc/
├── app/                          # Next.js 16 App Router
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Global styles
├── contracts/
│   └── shine-token/
│       ├── src/
│       │   └── lib.ts           # Smart contract source
│       ├── package.json          # Contract dependencies
│       ├── tsconfig.json         # Contract TypeScript config
│       └── build.sh              # Build script
├── public/                       # Static assets
├── .env.local                    # Environment variables (create from .env.local.example)
├── next.config.js
├── package.json
├── tsconfig.json
└── README.md
```

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ and Yarn 4+
- **NEAR CLI** - Install globally: `npm install -g near-cli` or `yarn global add near-cli`
- **NEAR Testnet Account** - Create at [wallet.testnet.near.org](https://wallet.testnet.near.org)

## Setup Instructions

### 1. Install Dependencies

```bash
# Install all dependencies (root + contract workspace)
yarn install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your values:

```env
NEXT_PUBLIC_NEAR_NETWORK=testnet
NEXT_PUBLIC_CONTRACT_NAME=mtn_shine.testnet
# Recommended: Use dRPC for reliable public RPC access
NEXT_PUBLIC_NODE_URL=https://near-testnet.drpc.org
# Alternative RPC providers:
# - https://rpc.testnet.fastnear.com (FastNear)
# - https://neart.lava.build (Lava Network)
# - https://rpc.testnet.near.org (Official - strict rate limits, not recommended)
```

### 3. Login to NEAR CLI

```bash
near login
```

This will open your browser to authorize the CLI with your NEAR wallet.

## Smart Contract Development

### Contract Overview

The SHINE Token contract (`contracts/shine-token/src/lib.ts`) provides:

- **Token Management:** Mint tokens (admin only), redeem tokens, track balances
- **Access Control:** Admin-only functions for minting and adding admins
- **History Tracking:** Redemption history per user
- **Leaderboard:** Top token holders view

### Contract Functions

#### Admin Functions (Admin Only)
- `init({ owner })` - Initialize contract with owner
- `mint_kudos({ recipient, amount, reason })` - Mint SHINE tokens to employee
- `add_admin({ new_admin })` - Add new admin account

#### Employee Functions
- `redeem({ reward_id, cost })` - Redeem tokens for a reward

#### View Functions (Public)
- `get_balance({ account_id })` - Get SHINE balance for account
- `get_redemptions({ account_id })` - Get redemption history for account
- `get_leaderboard({ limit })` - Get top token holders
- `total_supply()` - Get total SHINE tokens in circulation

### Building the Contract

```bash
# Using the build script (recommended)
cd contracts/shine-token
chmod +x build.sh
./build.sh
```

Or using yarn:

```bash
# From root directory
yarn contract:build

# Or from contract directory
cd contracts/shine-token
yarn build:release
```

The build script automatically handles yarn workspace dependencies and creates the necessary symlinks.

This creates `build/shine-token.wasm` which is ready for deployment.

### Deploying to Testnet

**Contract Account:** `mtn_shine.testnet`  
**Admin Account:** `shola_dev_1.testnet`  
**Test Employee Account:** `mtn-test-employee.testnet`

1. **Deploy the contract**:

```bash
cd contracts/shine-token
near deploy mtn_shine.testnet --wasmFile build/shine-token.wasm
```

2. **Initialize the contract** (only needed on first deployment):

```bash
near call mtn_shine.testnet init '{"owner":"shola_dev_1.testnet"}' --accountId shola_dev_1.testnet
```

**Note:** If you're redeploying an existing contract (e.g., after adding new methods like `transfer`), you only need to run step 1. The contract state (balances, admins, history) is preserved during redeployment.

### Testing the Contract

#### 1. Test Minting Tokens (Admin)

```bash
near call mtn_shine.testnet mint_kudos '{
  "recipient":"mtn-test-employee.testnet",
  "amount":10,
  "reason":"Great work on the project!"
}' --accountId shola_dev_1.testnet
```

#### 2. Check Balance

```bash
near view mtn_shine.testnet get_balance '{"account_id":"mtn-test-employee.testnet"}'
```

Expected output: `10`

#### 3. Test Redemption

```bash
near call mtn_shine.testnet redeem '{
  "reward_id":"airtime_10k",
  "cost":5
}' --accountId mtn-test-employee.testnet
```

#### 4. Check Balance After Redemption

```bash
near view mtn_shine.testnet get_balance '{"account_id":"mtn-test-employee.testnet"}'
```

Expected output: `5` (10 - 5 = 5)

#### 5. View Redemption History

```bash
near view mtn_shine.testnet get_redemptions '{"account_id":"mtn-test-employee.testnet"}'
```

#### 6. View Leaderboard

```bash
near view mtn_shine.testnet get_leaderboard '{"limit":10}'
```

#### 7. Test Admin Access Control

Try minting as a non-admin (should fail):

```bash
near call mtn_shine.testnet mint_kudos '{
  "recipient":"mtn-test-employee.testnet",
  "amount":5,
  "reason":"Test"
}' --accountId mtn-test-employee.testnet
```

Expected: Error - "Only admins can mint tokens"

#### 8. Add New Admin

```bash
near call mtn_shine.testnet add_admin '{
  "new_admin":"new-admin.testnet"
}' --accountId shola_dev_1.testnet
```

## Running the Frontend

### Development Mode

```bash
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
yarn build
yarn start
```

## Production Deployment

### Frontend Deployment (Vercel/Netlify)

1. **Build the project:**
   ```bash
   yarn build
   ```

2. **Set environment variables:**
   - `NEXT_PUBLIC_NEAR_NETWORK=testnet` (or `mainnet` for production)
   - `NEXT_PUBLIC_CONTRACT_NAME=mtn_shine.testnet` (your contract account)
   - `NEXT_PUBLIC_NODE_URL=https://rpc.testnet.near.org` (or mainnet RPC)

3. **Deploy to Vercel:**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel --prod
   ```

4. **Deploy to Netlify:**
   ```bash
   # Install Netlify CLI
   npm i -g netlify-cli
   
   # Deploy
   netlify deploy --prod
   ```

### Smart Contract Deployment (Mainnet)

1. **Build the contract:**
   ```bash
   cd contracts/shine-token
   ./build.sh
   ```

2. **Deploy to mainnet:**
   ```bash
   # Switch to mainnet
   near env set mainnet
   
   # Deploy (replace with your mainnet contract account)
   near deploy <your-contract-account>.near --wasmFile build/shine-token.wasm --accountId <your-account>.near
   ```

3. **Initialize the contract:**
   ```bash
   near call <your-contract-account>.near init '{"owner":"<owner-account>.near"}' --accountId <owner-account>.near
   ```

### Environment Variables for Production

Create a `.env.production` file:

```env
NEXT_PUBLIC_NEAR_NETWORK=mainnet
NEXT_PUBLIC_CONTRACT_NAME=your-contract-account.near
NEXT_PUBLIC_NODE_URL=https://rpc.mainnet.near.org
NEXT_PUBLIC_WALLET_URL=https://wallet.near.org
NEXT_PUBLIC_HELPER_URL=https://helper.mainnet.near.org
```

### Security Checklist

- [ ] Verify contract account has proper access controls
- [ ] Review admin accounts list
- [ ] Test all contract functions on testnet first
- [ ] Set up monitoring for rate limits
- [ ] Configure CORS if needed
- [ ] Review and update error messages for production
- [ ] Test wallet connections on production network

## Next Steps

### Milestone 2: Basic Wallet Connection
- Integrate NEAR Wallet Selector
- Create sign-in page
- Display connected account

### Milestone 3: Employee Dashboard UI
- Balance display component
- Rewards catalog
- Transaction handling

### Milestone 4: Admin Portal
- Admin-only mint interface
- Employee management

### Milestone 5: Integration & Polish ✅ Complete
- ✅ Redemption history display on employee dashboard
- ✅ Public leaderboard on employee dashboard
- ✅ Comprehensive error handling with rate limit protection
- ✅ Production deployment guide (see below)

## Troubleshooting

### Contract Build Fails

- Ensure you're in `contracts/shine-token` directory
- Run `yarn install` to install dependencies
- Check that `near-sdk-js` is installed: `yarn why near-sdk-js`
- Rebuild: `./build.sh`

### Deployment Fails

- Ensure you're logged in: `near login`
- Check account has enough balance: `near state shola_dev_1.testnet`
- Verify contract account exists: `near state mtn_shine.testnet`

### View Calls Return Errors

- Ensure contract is initialized: `near view mtn_shine.testnet total_supply`
- Check account IDs are correct (case-sensitive)
- Verify you're on testnet: `near env`

### "not a function" Error

If you get a "not a function" error when calling contract methods:

**Option 1: Clear Contract State (Recommended)**

Use the `near-clear-state` tool to clear the corrupted state:

```bash
# Install near-clear-state
git clone https://github.com/near-examples/near-clear-state.git
cd near-clear-state
npm install

# Clear the contract state
npx near-clear-state clear-state --account mtn_shine.testnet

# Redeploy the contract
cd ../contracts/shine-token
near deploy mtn_shine.testnet --wasmFile build/shine-token.wasm

# Reinitialize
near call mtn_shine.testnet init '{"owner":"shola_dev_1.testnet"}' --accountId shola_dev_1.testnet
```

**Option 2: Use Reset Method (If Available)**

If the contract has a `reset_contract` method:

```bash
near call mtn_shine.testnet reset_contract '{}' --accountId shola_dev_1.testnet
near call mtn_shine.testnet init '{"owner":"shola_dev_1.testnet"}' --accountId shola_dev_1.testnet
```

**Option 3: Delete and Recreate Account**

```bash
# Delete the account (sends remaining balance to beneficiary)
near delete-account mtn_shine.testnet shola_dev_1.testnet

# Recreate the account
near create-account mtn_shine.testnet --masterAccount shola_dev_1.testnet --initialBalance 10

# Deploy and initialize
cd contracts/shine-token
near deploy mtn_shine.testnet --wasmFile build/shine-token.wasm
near call mtn_shine.testnet init '{"owner":"shola_dev_1.testnet"}' --accountId shola_dev_1.testnet
```

**Root Cause:** This error typically occurs when Map/Set objects are corrupted in storage. The contract now includes proper serializers to prevent this issue.

## Useful NEAR CLI Commands

```bash
# Check account balance
near state shola_dev_1.testnet

# View contract state
near view mtn_shine.testnet total_supply

# Check transaction status
near tx-status TRANSACTION_HASH --accountId YOUR_ACCOUNT.testnet

# Switch networks
near env set testnet
near env set mainnet

# List all accounts
near keys shola_dev_1.testnet
```

## Resources

- [NEAR Documentation](https://docs.near.org)
- [NEAR SDK JS](https://github.com/near/near-sdk-js)
- [NEAR Wallet Selector](https://github.com/near/wallet-selector)
- [Next.js Documentation](https://nextjs.org/docs)

## License

MIT

## Support

For issues or questions, please contact the MTN development team.
