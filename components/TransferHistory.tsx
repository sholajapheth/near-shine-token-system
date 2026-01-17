'use client';

import { useEffect, useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { viewContractMethod } from '@/lib/contract/calls';
import { getOrCreateRequest } from '@/lib/contract/requestCache';
import { ArrowRight, ArrowLeft, History, Package } from 'lucide-react';

interface Transfer {
  from: string;
  to: string;
  amount: number;
  timestamp: string;
}

export function TransferHistory() {
  const { accountId, isSignedIn } = useWallet();
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn || !accountId) {
      setTransfers([]);
      setLoading(false);
      return;
    }

    const loadTransfers = async () => {
      try {
        setLoading(true);
        setError(null);

        const cacheKey = `transfers:${accountId}`;
        const result = await getOrCreateRequest(cacheKey, () =>
          viewContractMethod('get_transfers', { account_id: accountId })
        );

        if (Array.isArray(result)) {
          // Convert timestamp from bigint/number to readable format
          const formattedTransfers: Transfer[] = result.map((t: any) => ({
            from: t.from,
            to: t.to,
            amount: t.amount,
            timestamp: typeof t.timestamp === 'bigint' 
              ? Number(t.timestamp) / 1_000_000 // Convert nanoseconds to milliseconds
              : t.timestamp,
          }));
          setTransfers(formattedTransfers);
        } else {
          setTransfers([]);
        }
      } catch (err: any) {
        console.error('Error loading transfer history:', err);
        const errorMessage = err.message || 'Failed to load transfer history';
        
        if (errorMessage.includes('Rate limit') || errorMessage.includes('RATE_LIMIT')) {
          // Don't show error for rate limits, just log
          console.warn('Rate limit hit while loading transfer history');
          setError(null);
        } else if (
          errorMessage.includes('MethodNotFound') || 
          errorMessage.includes('MethodResolveError') ||
          errorMessage.includes('wasm execution failed')
        ) {
          // Contract not redeployed yet - show helpful message
          setError('Transfer feature not available yet. Contract needs to be redeployed with the new transfer methods.');
        } else {
          setError(errorMessage);
        }
      } finally {
        setLoading(false);
      }
    };

    loadTransfers();
  }, [accountId, isSignedIn]);

  const formatTimestamp = (timestamp: string | number): string => {
    try {
      const date = new Date(Number(timestamp));
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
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
          Transfer History
        </h2>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading transfer history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <History className="w-6 h-6" />
          Transfer History
        </h2>
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <History className="w-6 h-6" />
        Transfer History
      </h2>

      {transfers.length === 0 ? (
        <div className="text-center py-8">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No transfers yet.</p>
          <p className="text-sm text-gray-500 mt-2">
            Transfer tokens to other employees to see history here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {transfers.map((transfer, index) => {
            const isSent = transfer.from === accountId;
            const otherParty = isSent ? transfer.to : transfer.from;
            
            return (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${
                  isSent
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-green-50 border-green-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    {isSent ? (
                      <ArrowRight className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    ) : (
                      <ArrowLeft className="w-5 h-5 text-green-600 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className={`font-semibold ${isSent ? 'text-blue-900' : 'text-green-900'}`}>
                        {isSent ? 'Sent to' : 'Received from'}{' '}
                        <span className="font-mono text-sm">
                          {otherParty.split('.')[0]}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500 font-mono">
                        {otherParty}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatTimestamp(transfer.timestamp)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-xl font-bold ${isSent ? 'text-blue-600' : 'text-green-600'}`}>
                      {isSent ? '-' : '+'}{transfer.amount}
                    </p>
                    <p className="text-xs text-gray-500">SHINE</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
