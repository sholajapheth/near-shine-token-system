'use client';

import { useEffect, useState } from 'react';
import { initWalletSelector } from '@/lib/near/wallet';
import type { WalletSelector } from '@near-wallet-selector/core';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    initWalletSelector()
      .then(() => {
        setInitialized(true);
      })
      .catch((error) => {
        console.error('Failed to initialize wallet selector:', error);
        setInitialized(true); // Still render children even if wallet init fails
      });
  }, []);

  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Initializing wallet...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
