'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { viewContractMethod } from '@/lib/contract/calls';
import { getOrCreateRequest } from '@/lib/contract/requestCache';

export interface Redemption {
  user: string;
  reward_id: string;
  cost: number;
  timestamp: string;
}

interface ShineContextType {
  balance: number;
  redemptions: Redemption[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  rateLimited: boolean;
}

const ShineContext = createContext<ShineContextType | undefined>(undefined);

export function ShineProvider({ children }: { children: React.ReactNode }) {
  const { accountId, isSignedIn } = useWallet();
  const [balance, setBalance] = useState<number>(0);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(120000); // Start with 120 seconds (2 minutes)
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const backoffMultiplier = useRef(1);
  const lastRequestTime = useRef<number>(0);
  const MIN_REQUEST_INTERVAL = 5000; // Minimum 5 seconds between requests

  const loadData = useCallback(async (skipCache = false) => {
    if (!isSignedIn || !accountId) {
      setBalance(0);
      setRedemptions([]);
      setLoading(false);
      return;
    }

    // Skip if rate limited (unless manual refresh)
    if (rateLimited && !skipCache) {
      console.warn('Skipping request - rate limited');
      return;
    }

    // Enforce minimum interval between requests
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime.current;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL && !skipCache) {
      console.warn(`Skipping request - too soon (${timeSinceLastRequest}ms < ${MIN_REQUEST_INTERVAL}ms)`);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      lastRequestTime.current = now;

      // Create cache keys
      const balanceKey = `balance:${accountId}`;
      const redemptionsKey = `redemptions:${accountId}`;

      // Load balance with caching
      const balanceResult = await (skipCache
        ? viewContractMethod('get_balance', { account_id: accountId })
        : getOrCreateRequest(balanceKey, () =>
            viewContractMethod('get_balance', { account_id: accountId })
          ));
      setBalance(Number(balanceResult) || 0);

      // Load redemption history with caching
      const redemptionsResult = await (skipCache
        ? viewContractMethod('get_redemptions', { account_id: accountId })
        : getOrCreateRequest(redemptionsKey, () =>
            viewContractMethod('get_redemptions', { account_id: accountId })
          ));
      setRedemptions(Array.isArray(redemptionsResult) ? redemptionsResult : []);

      // Reset rate limit state on success
      if (rateLimited) {
        setRateLimited(false);
        backoffMultiplier.current = 1;
        setRefreshInterval(120000); // Reset to 120 seconds (2 minutes)
      }
    } catch (err: any) {
      console.error('Error loading SHINE data:', err);
      const errorMessage = err.message || 'Failed to load balance';

      // Handle rate limits with exponential backoff
      if (
        errorMessage.includes('Rate limit') ||
        errorMessage.includes('RATE_LIMIT') ||
        err.code === 'RATE_LIMIT'
      ) {
        setRateLimited(true);
        // Exponential backoff: 120s, 240s, 480s, max 10 minutes
        const newInterval = Math.min(120000 * backoffMultiplier.current * 2, 600000);
        setRefreshInterval(newInterval);
        backoffMultiplier.current *= 2;
        console.warn(`Rate limited. Backing off to ${newInterval / 1000}s (${newInterval / 60000} minutes)`);
        setError(null); // Don't show error to user
      } else if (
        errorMessage.includes('Invalid response') ||
        errorMessage.includes('Failed to decode') ||
        errorMessage.includes('HTTP')
      ) {
        // Network or parsing errors - show but don't break the UI
        console.error('Network/parsing error:', errorMessage);
        setError(`Connection issue: ${errorMessage}`);
      } else {
        setError(errorMessage);
      }
      // Don't set balance to 0 on error - keep previous value
    } finally {
      setLoading(false);
    }
  }, [accountId, isSignedIn, rateLimited]);

  const refresh = async () => {
    await loadData(true); // Skip cache on manual refresh
  };

  useEffect(() => {
    if (!isSignedIn || !accountId) {
      setBalance(0);
      setRedemptions([]);
      setLoading(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Initial load with a small delay to avoid immediate rate limits
    const initialDelay = rateLimited ? 2000 : 1000; // 1-2 second delay
    const initialTimeout = setTimeout(() => {
      loadData();
    }, initialDelay);

    // Set up auto-refresh (only if not rate limited, or with longer interval)
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    intervalRef.current = setInterval(() => {
      // Only refresh if not rate limited
      if (!rateLimited) {
        loadData();
      }
    }, refreshInterval);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

  }, [accountId, isSignedIn, refreshInterval, rateLimited, loadData]);

  return (
    <ShineContext.Provider
      value={{
        balance,
        redemptions,
        loading,
        error,
        refresh,
        rateLimited,
      }}
    >
      {children}
    </ShineContext.Provider>
  );
}

export function useShine() {
  const context = useContext(ShineContext);
  if (context === undefined) {
    throw new Error('useShine must be used within a ShineProvider');
  }
  return context;
}
