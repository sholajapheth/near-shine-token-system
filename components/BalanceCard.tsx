'use client';

import { useShine } from '@/hooks/useShine';
import { AlertTriangle } from 'lucide-react';

export function BalanceCard() {
  const { balance, loading, error } = useShine();

  if (loading) {
    return (
      <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-2xl shadow-xl p-8 text-white">
        <h2 className="text-lg font-semibold mb-2">Your SHINE Balance</h2>
        <div className="text-6xl font-bold mb-4">...</div>
        <p className="text-yellow-100">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-2xl shadow-xl p-8 text-white">
        <h2 className="text-lg font-semibold mb-2">Your SHINE Balance</h2>
        <div className="text-6xl font-bold mb-4">{balance}</div>
        <p className="text-yellow-100 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-2xl shadow-xl p-8 text-white">
      <h2 className="text-lg font-semibold mb-2">Your SHINE Balance</h2>
      <div className="text-6xl font-bold mb-4">{balance}</div>
      <p className="text-yellow-100">
        Keep earning through kudos and achievements!
      </p>
    </div>
  );
}
