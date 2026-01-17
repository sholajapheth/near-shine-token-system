'use client';

import { useEffect, useState, useCallback } from 'react';
import { initWalletSelector, getWalletSelector, getModal, getAccountId } from '@/lib/near/wallet';
import type { WalletSelector, AccountState } from '@near-wallet-selector/core';

export function useWallet() {
  const [selector, setSelector] = useState<WalletSelector | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const walletSelector = await initWalletSelector();
        setSelector(walletSelector);

        // Get initial account
        const accounts = walletSelector.store.getState().accounts;
        if (accounts.length > 0) {
          setAccountId(accounts[0].accountId);
        }

        // Subscribe to account changes
        const subscription = walletSelector.store.observable.subscribe((state) => {
          const accounts = state.accounts;
          setAccountId(accounts.length > 0 ? accounts[0].accountId : null);
        });

        setLoading(false);

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error('Failed to initialize wallet:', error);
        setLoading(false);
      }
    };

    init();
  }, []);

  const signIn = useCallback(async () => {
    if (!selector) {
      await initWalletSelector();
      const newSelector = getWalletSelector();
      if (!newSelector) return;
      setSelector(newSelector);
    }

    const modal = getModal();
    if (modal) {
      modal.show();
    }
  }, [selector]);

  const signOut = useCallback(async () => {
    if (!selector) return;

    const wallet = await selector.wallet();
    if (wallet) {
      await wallet.signOut();
      setAccountId(null);
    }
  }, [selector]);

  return {
    selector,
    accountId,
    loading,
    signIn,
    signOut,
    isSignedIn: !!accountId,
  };
}
