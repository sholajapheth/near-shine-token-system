'use client';

import { useWallet } from '@/hooks/useWallet';
import { WalletButton } from '@/components/WalletButton';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';

export default function Home() {
  const { accountId, loading, isSignedIn } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (isSignedIn && accountId) {
      router.push('/dashboard');
    }
  }, [isSignedIn, accountId, router]);

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading MTN SHINE...</p>
        </div>
      </main>
    );
  }

  if (isSignedIn) {
    return null; // Will redirect to dashboard
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-br from-yellow-50 to-yellow-100">
      <div className="text-center bg-white rounded-2xl shadow-2xl p-12 max-w-md">
        <div className="flex justify-center mb-6">
          <Sparkles className="w-16 h-16 text-yellow-500" />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          MTN SHINE Rewards
        </h1>
        <p className="text-gray-600 mb-8">
          Transform recognition into real rewards. Sign in to start earning SHINE tokens!
        </p>
        <WalletButton />
        <p className="text-sm text-gray-500 mt-6">
          Connect your NEAR wallet to continue
        </p>
      </div>
    </main>
  );
}
