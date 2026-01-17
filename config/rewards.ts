import type { LucideIcon } from 'lucide-react';
import { Smartphone, Umbrella, Phone, DollarSign, Plane } from 'lucide-react';

export interface Reward {
  id: string;
  name: string;
  cost: number;
  icon: LucideIcon;
  description: string;
}

export const REWARDS_CATALOG: Reward[] = [
  {
    id: 'airtime_10k',
    name: 'N10,000 Airtime',
    cost: 100,
    icon: Smartphone,
    description: 'Instant airtime top-up'
  },
  {
    id: 'vacation_day',
    name: 'Extra Vacation Day',
    cost: 200,
    icon: Umbrella,
    description: 'One additional paid day off'
  },
  {
    id: 'mtn_phone',
    name: 'MTN Smartphone',
    cost: 500,
    icon: Phone,
    description: 'Entry-level MTN device'
  },
  {
    id: 'cash_100k',
    name: 'N100,000 Cash Bonus',
    cost: 1000,
    icon: DollarSign,
    description: 'Direct deposit to bank account'
  },
  {
    id: 'weekend_trip',
    name: 'Weekend Getaway',
    cost: 5000,
    icon: Plane,
    description: 'Weekend trip for 2 people'
  }
];

export function getRewardById(id: string): Reward | undefined {
  return REWARDS_CATALOG.find(reward => reward.id === id);
}
