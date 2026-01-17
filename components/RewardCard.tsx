'use client';

import { Reward } from '@/config/rewards';
import { useShine } from '@/hooks/useShine';
import { callContractMethod } from '@/lib/contract/calls';
import { useState } from 'react';
import { CheckCircle } from 'lucide-react';

interface RewardCardProps {
  reward: Reward;
  onRedeem?: () => void;
}

export function RewardCard({ reward, onRedeem }: RewardCardProps) {
  const { balance, loading: balanceLoading, refresh } = useShine();
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAfford = balance >= reward.cost;
  const isLoading = balanceLoading || redeeming;

  const handleRedeem = async () => {
    if (!canAfford || isLoading) return;

    setRedeeming(true);
    setError(null);

    try {
      await callContractMethod('redeem', {
        reward_id: reward.id,
        cost: reward.cost,
      });

      // Refresh balance after redemption
      await refresh();

      if (onRedeem) {
        onRedeem();
      }

      // Show success (you could use a toast library here)
      alert(`Successfully redeemed ${reward.name}!`);
    } catch (err: any) {
      console.error('Redemption failed:', err);
      setError(err.message || 'Failed to redeem reward');
      alert(`Failed to redeem: ${err.message || 'Unknown error'}`);
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div
      className={`border-2 rounded-xl p-6 transition-all ${
        canAfford && !isLoading
          ? 'border-gray-200 hover:border-yellow-400 hover:shadow-lg cursor-pointer'
          : 'border-gray-200 opacity-75'
      }`}
    >
      <div className="mb-4 flex justify-center">
        <reward.icon className="w-16 h-16 text-yellow-500" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{reward.name}</h3>
      <p className="text-gray-600 mb-4">{reward.description}</p>
      <div className="flex items-center justify-between">
        <span className="text-2xl font-bold text-yellow-500">
          {reward.cost} SHINE
        </span>
        <button
          onClick={handleRedeem}
          disabled={!canAfford || isLoading}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            canAfford && !isLoading
              ? 'bg-yellow-400 hover:bg-yellow-500 text-gray-900'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {redeeming
            ? 'Redeeming...'
            : canAfford
            ? 'Redeem'
            : 'Not Enough'}
        </button>
      </div>
      {error && (
        <p className="text-red-500 text-sm mt-2">{error}</p>
      )}
    </div>
  );
}
