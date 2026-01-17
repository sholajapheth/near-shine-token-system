'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { viewContractMethod } from '@/lib/contract/calls';
import { Trophy, Medal, Award } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { useShine } from '@/contexts/ShineContext';
import { getOrCreateRequest } from '@/lib/contract/requestCache';

interface LeaderboardEntry {
  account_id: string;
  balance: number;
  rank: number;
}

export function Leaderboard() {
  const { accountId } = useWallet();
  const { rateLimited } = useShine();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastRequestTime = useRef<number>(0);
  const MIN_REQUEST_INTERVAL = 5000; // Minimum 5 seconds between requests

  const loadLeaderboard = useCallback(async (skipCache = false) => {
    // Skip if rate limited (unless manual refresh)
    if (rateLimited && !skipCache) {
      console.warn('Skipping leaderboard request - rate limited');
      return;
    }

    // Enforce minimum interval between requests
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime.current;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL && !skipCache) {
      console.warn(`Skipping leaderboard request - too soon (${timeSinceLastRequest}ms < ${MIN_REQUEST_INTERVAL}ms)`);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      lastRequestTime.current = now;

      const cacheKey = 'leaderboard:top10';
      
      const result = await (skipCache
        ? viewContractMethod('get_leaderboard', { limit: 10 })
        : getOrCreateRequest(cacheKey, () =>
            viewContractMethod('get_leaderboard', { limit: 10 })
          ));

      if (Array.isArray(result)) {
        const entries: LeaderboardEntry[] = result.map(([account_id, balance]: [string, number], index: number) => ({
          account_id,
          balance,
          rank: index + 1,
        }));
        setLeaderboard(entries);
      } else {
        setLeaderboard([]);
      }
    } catch (err: any) {
      console.error('Error loading leaderboard:', err);
      const errorMessage = err.message || 'Failed to load leaderboard';
      
      if (errorMessage.includes('Rate limit') || errorMessage.includes('RATE_LIMIT')) {
        console.warn('Rate limit hit while loading leaderboard');
        setError(null); // Don't show error to user
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }, [rateLimited]);

  useEffect(() => {
    // Initial load with a delay to avoid immediate rate limits
    const initialDelay = rateLimited ? 2000 : 1500; // 1.5-2 second delay
    const initialTimeout = setTimeout(() => {
      loadLeaderboard();
    }, initialDelay);

    // Refresh every 2 minutes (longer interval to avoid rate limits)
    // Only refresh if not rate limited
    const interval = setInterval(() => {
      if (!rateLimited) {
        loadLeaderboard();
      }
    }, 120000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [loadLeaderboard, rateLimited]);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="text-gray-500 font-bold">{rank}</span>;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Trophy className="w-6 h-6" />
          Leaderboard
        </h2>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Trophy className="w-6 h-6" />
          Leaderboard
        </h2>
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <p className="text-red-700 text-sm">Failed to load leaderboard</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Trophy className="w-6 h-6" />
        Top Performers
      </h2>

      {leaderboard.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600">No entries yet. Be the first!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {leaderboard.map((entry) => {
            const isCurrentUser = entry.account_id === accountId;
            return (
              <div
                key={entry.account_id}
                className={`flex items-center justify-between p-4 rounded-lg transition-colors ${
                  isCurrentUser
                    ? 'bg-yellow-50 border-2 border-yellow-400'
                    : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 flex items-center justify-center">
                    {getRankIcon(entry.rank)}
                  </div>
                  <div className="flex-1">
                    <p className={`font-semibold ${isCurrentUser ? 'text-yellow-700' : 'text-gray-900'}`}>
                      {entry.account_id.split('.')[0]}
                      {isCurrentUser && (
                        <span className="ml-2 text-xs bg-yellow-400 text-gray-900 px-2 py-1 rounded-full">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 font-mono">
                      {entry.account_id}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-xl font-bold ${isCurrentUser ? 'text-yellow-600' : 'text-yellow-500'}`}>
                    {entry.balance}
                  </p>
                  <p className="text-xs text-gray-500">SHINE</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
