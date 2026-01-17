'use client';

import { useShine } from '@/hooks/useShine';
import { History, Package } from 'lucide-react';
import { REWARDS_CATALOG } from '@/config/rewards';

export function RedemptionHistory() {
  const { redemptions, loading } = useShine();

  const getRewardName = (rewardId: string) => {
    const reward = REWARDS_CATALOG.find(r => r.id === rewardId);
    return reward ? reward.name : rewardId;
  };

  const formatDate = (timestamp: string) => {
    try {
      // Handle both string and bigint timestamps
      const ts = typeof timestamp === 'string' ? parseInt(timestamp) : Number(timestamp);
      const date = new Date(ts / 1_000_000); // NEAR timestamps are in nanoseconds
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Unknown date';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <History className="w-6 h-6" />
          Redemption History
        </h2>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <History className="w-6 h-6" />
        Redemption History
      </h2>

      {redemptions.length === 0 ? (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 text-lg mb-2">No redemptions yet</p>
          <p className="text-gray-500 text-sm">
            Start redeeming rewards to see your history here!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {redemptions.map((redemption, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border-l-4 border-yellow-400"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center">
                  <Package className="w-6 h-6 text-gray-900" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {getRewardName(redemption.reward_id)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatDate(redemption.timestamp)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-yellow-500">
                  -{redemption.cost}
                </p>
                <p className="text-xs text-gray-500">SHINE</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
