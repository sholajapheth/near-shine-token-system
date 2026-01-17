import { NearBindgen, near, call, view, initialize, serialize, deserialize } from 'near-sdk-js';
import { AccountId } from 'near-sdk-js/lib/types';

interface Redemption {
  user: AccountId;
  reward_id: string;
  cost: number;
  timestamp: bigint;
}

interface Transfer {
  from: AccountId;
  to: AccountId;
  amount: number;
  timestamp: bigint;
}

// Custom serializers for Map and Set
function serializeMapSet(value: any): any {
  if (value instanceof Map) {
    return { __type: 'Map', value: Array.from(value.entries()) };
  }
  if (value instanceof Set) {
    return { __type: 'Set', value: Array.from(value) };
  }
  if (Array.isArray(value)) {
    return value.map(serializeMapSet);
  }
  if (value && typeof value === 'object') {
    const result: any = {};
    for (const key in value) {
      result[key] = serializeMapSet(value[key]);
    }
    return result;
  }
  return value;
}

function deserializeMapSet(value: any): any {
  if (value && typeof value === 'object' && value.__type === 'Map') {
    return new Map(value.value);
  }
  if (value && typeof value === 'object' && value.__type === 'Set') {
    return new Set(value.value);
  }
  if (Array.isArray(value)) {
    return value.map(deserializeMapSet);
  }
  if (value && typeof value === 'object') {
    const result: any = {};
    for (const key in value) {
      result[key] = deserializeMapSet(value[key]);
    }
    return result;
  }
  return value;
}

@NearBindgen({
  serializer: (value) => serialize(serializeMapSet(value)),
  deserializer: (value) => deserializeMapSet(deserialize(value))
})
class ShineToken {
  balances: Map<AccountId, number> = new Map();
  admins: Set<AccountId> = new Set();
  redemption_history: Redemption[] = [];
  transfer_history: Transfer[] = [];
  _total_supply: number = 0;

  @initialize({})
  init({ owner }: { owner: AccountId }): void {
    this.admins.add(owner);
    near.log(`SHINE Token initialized with owner: ${owner}`);
  }

  // Only admins (MTN HR) can mint tokens
  @call({})
  mint_kudos({ recipient, amount, reason }: { 
    recipient: AccountId; 
    amount: number;
    reason: string;
  }): void {
    // Check if caller is admin
    const sender = near.predecessorAccountId();
    if (!this.admins.has(sender)) {
      throw new Error('Only admins can mint tokens');
    }

    const current = this.balances.get(recipient) || 0;
    this.balances.set(recipient, current + amount);
    this._total_supply += amount;

    near.log(`✨ ${recipient} received ${amount} SHINE for: ${reason}`);
  }

  // Employee redeems tokens for reward
  @call({})
  redeem({ reward_id, cost }: { reward_id: string; cost: number }): void {
    const sender = near.predecessorAccountId();
    const balance = this.balances.get(sender) || 0;

    if (balance < cost) {
      throw new Error(`Insufficient balance. You have ${balance} SHINE, need ${cost}`);
    }

    // Deduct tokens
    this.balances.set(sender, balance - cost);
    this._total_supply -= cost;

    // Record redemption
    this.redemption_history.push({
      user: sender,
      reward_id,
      cost,
      timestamp: near.blockTimestamp(),
    });

    near.log(`🎁 ${sender} redeemed ${cost} SHINE for reward: ${reward_id}`);
  }

  // View balance
  @view({})
  get_balance({ account_id }: { account_id: AccountId }): number {
    return this.balances.get(account_id) || 0;
  }

  // View redemption history
  @view({})
  get_redemptions({ account_id }: { account_id: AccountId }): Redemption[] {
    return this.redemption_history.filter(r => r.user === account_id);
  }

  // Employee transfers tokens to another employee
  @call({})
  transfer({ recipient, amount }: { recipient: AccountId; amount: number }): void {
    const sender = near.predecessorAccountId();
    
    // Cannot transfer to self
    if (sender === recipient) {
      throw new Error('Cannot transfer tokens to yourself');
    }

    // Amount must be positive
    if (amount <= 0) {
      throw new Error('Transfer amount must be greater than 0');
    }

    // Check sender has sufficient balance
    const senderBalance = this.balances.get(sender) || 0;
    if (senderBalance < amount) {
      throw new Error(`Insufficient balance. You have ${senderBalance} SHINE, need ${amount}`);
    }

    // Get recipient balance
    const recipientBalance = this.balances.get(recipient) || 0;

    // Transfer tokens (deduct from sender, add to recipient)
    this.balances.set(sender, senderBalance - amount);
    this.balances.set(recipient, recipientBalance + amount);

    // Initialize transfer_history if it doesn't exist (for contracts upgraded from older versions)
    if (!this.transfer_history) {
      this.transfer_history = [];
    }

    // Record transfer in history
    const transfer: Transfer = {
      from: sender,
      to: recipient,
      amount,
      timestamp: near.blockTimestamp(),
    };
    this.transfer_history.push(transfer);

    // Note: total_supply does NOT change (transfers are balance movements, not minting/burning)
    near.log(`💸 ${sender} transferred ${amount} SHINE to ${recipient}`);
  }

  // View transfer history (both sent and received)
  @view({})
  get_transfers({ account_id }: { account_id: AccountId }): Transfer[] {
    // Handle case where transfer_history might not be initialized (for contracts deployed before transfer feature)
    if (!this.transfer_history || this.transfer_history.length === 0) {
      return [];
    }
    return this.transfer_history.filter(
      t => t.from === account_id || t.to === account_id
    );
  }

  // Admin: Add new admin
  @call({})
  add_admin({ new_admin }: { new_admin: AccountId }): void {
    const sender = near.predecessorAccountId();
    if (!this.admins.has(sender)) {
      throw new Error('Only admins can add admins');
    }
    this.admins.add(new_admin);
    near.log(`👤 ${new_admin} is now an admin`);
  }

  // View total supply
  @view({})
  total_supply(): number {
    return this._total_supply;
  }

  // Check if account is admin
  @view({})
  is_admin({ account_id }: { account_id: AccountId }): boolean {
    return this.admins.has(account_id);
  }

  // Leaderboard: Top token holders
  @view({})
  get_leaderboard({ limit }: { limit: number }): Array<[AccountId, number]> {
    const sorted = Array.from(this.balances.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);
    return sorted;
  }

  // Admin: Reset contract state (for development/testing only)
  @call({})
  reset_contract(): void {
    const sender = near.predecessorAccountId();
    if (!this.admins.has(sender)) {
      throw new Error('Only admins can reset the contract');
    }
    // Clear all state
    this.balances.clear();
    this.admins.clear();
    this.redemption_history = [];
    this.transfer_history = [];
    this._total_supply = 0;
    near.log('Contract state has been reset');
  }
}
