'use client';

import { useWallet } from '@/hooks/useWallet';
import { WalletButton } from '@/components/WalletButton';
import { BalanceCard } from '@/components/BalanceCard';
import { RewardsCatalog } from '@/components/RewardsCatalog';
import { RedemptionHistory } from '@/components/RedemptionHistory';
import { Leaderboard } from '@/components/Leaderboard';
import { TransferTokens } from '@/components/TransferTokens';
import { TransferHistory } from '@/components/TransferHistory';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Shield, Sparkles } from 'lucide-react';

export default function DashboardPage() {
  const { accountId, loading, isSignedIn } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isSignedIn) {
      router.push('/');
    }
  }, [loading, isSignedIn, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return null; // Will redirect to home
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 p-8">
      {/* Header */}
      <header className="bg-white rounded-2xl shadow-lg p-6 mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-8 h-8" />
              MTN SHINE Rewards
            </h1>
            <p className="text-gray-600 mt-1">
              Welcome back, {accountId?.split('.')[0]}!
            </p>
          </div>
          <div className="flex gap-4 items-center">
            <button
              onClick={() => router.push('/admin')}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Admin Portal
            </button>
            <WalletButton />
          </div>
        </div>
      </header>

      {/* Balance Card */}
      <div className="mb-8">
        <BalanceCard />
      </div>

      {/* Transfer Tokens */}
      <div className="mb-8">
        <TransferTokens />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Rewards Catalog */}
        <div className="lg:col-span-2">
          <RewardsCatalog />
        </div>

        {/* Redemption History */}
        <div>
          <RedemptionHistory />
        </div>

        {/* Transfer History */}
        <div>
          <TransferHistory />
        </div>

        {/* Leaderboard */}
        <div className="lg:col-span-2">
          <Leaderboard />
        </div>
      </div>
    </div>
  );
}
