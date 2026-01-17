'use client';

import { useWallet } from '@/hooks/useWallet';

export function WalletButton() {
  const { accountId, loading, signIn, signOut, isSignedIn } = useWallet();

  if (loading) {
    return (
      <button
        disabled
        className="px-6 py-2 bg-gray-200 text-gray-500 rounded-lg cursor-not-allowed"
      >
        Loading...
      </button>
    );
  }

  if (isSignedIn && accountId) {
    return (
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-700 font-medium">
          {accountId}
        </span>
        <button
          onClick={signOut}
          className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={signIn}
      className="px-6 py-2 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-semibold rounded-lg transition-colors"
    >
      Connect Wallet
    </button>
  );
}
