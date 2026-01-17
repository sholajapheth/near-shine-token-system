'use client';

import { useEffect, useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { viewContractMethod } from '@/lib/contract/calls';
import { getOrCreateRequest } from '@/lib/contract/requestCache';

export function useAdmin() {
  const { accountId, isSignedIn } = useWallet();
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn || !accountId) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const checkAdmin = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Use cache to prevent duplicate requests
        const cacheKey = `is_admin:${accountId}`;
        const result = await getOrCreateRequest(cacheKey, () =>
          viewContractMethod('is_admin', {
            account_id: accountId,
          })
        );
        setIsAdmin(Boolean(result));
      } catch (err: any) {
        console.error('Error checking admin status:', err);
        const errorMessage = err.message || 'Failed to check admin status';
        
        // Don't show error for rate limits
        if (errorMessage.includes('Rate limit') || errorMessage.includes('RATE_LIMIT') || err.code === 'RATE_LIMIT') {
          console.warn('Rate limit hit while checking admin status');
          setError(null);
        } else {
          setError(errorMessage);
        }
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    };

    checkAdmin();
  }, [accountId, isSignedIn]);

  return { isAdmin, loading, error };
}
