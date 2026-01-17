'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { viewContractMethod } from '@/lib/contract/calls';
import { useShine } from '@/contexts/ShineContext';
import { getOrCreateRequest } from '@/lib/contract/requestCache';
import { Users, RefreshCw, X } from 'lucide-react';

interface EmployeeBalance {
  account_id: string;
  balance: number;
}

export function EmployeeList() {
  const { refresh, rateLimited } = useShine();
  const [employees, setEmployees] = useState<EmployeeBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastRequestTime = useRef<number>(0);
  const MIN_REQUEST_INTERVAL = 5000; // Minimum 5 seconds between requests

  const loadLeaderboard = useCallback(async (skipCache = false) => {
    // Skip if rate limited (unless manual refresh)
    if (rateLimited && !skipCache) {
      console.warn('Skipping employee list request - rate limited');
      return;
    }

    // Enforce minimum interval between requests
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime.current;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL && !skipCache) {
      console.warn(`Skipping employee list request - too soon (${timeSinceLastRequest}ms < ${MIN_REQUEST_INTERVAL}ms)`);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      lastRequestTime.current = now;

      const cacheKey = 'leaderboard:top20';
      
      // Get top 20 employees from leaderboard
      const leaderboard = await (skipCache
        ? viewContractMethod('get_leaderboard', { limit: 20 })
        : getOrCreateRequest(cacheKey, () =>
            viewContractMethod('get_leaderboard', { limit: 20 })
          ));

      if (Array.isArray(leaderboard)) {
        const employeeList: EmployeeBalance[] = leaderboard.map(([account_id, balance]: [string, number]) => ({
          account_id,
          balance,
        }));
        setEmployees(employeeList);
      } else {
        setEmployees([]);
      }
    } catch (err: any) {
      console.error('Error loading employee list:', err);
      const errorMessage = err.message || 'Failed to load employees';
      
      if (errorMessage.includes('Rate limit') || errorMessage.includes('RATE_LIMIT')) {
        console.warn('Rate limit hit while loading employees');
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

    // Refresh every 60 seconds (only if not rate limited)
    const interval = setInterval(() => {
      if (!rateLimited) {
        loadLeaderboard();
      }
    }, 60000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [loadLeaderboard, rateLimited]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Users className="w-6 h-6" />
          Employee Balances
        </h2>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading employees...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Users className="w-6 h-6" />
          Employee Balances
        </h2>
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 flex items-center gap-2">
          <X className="w-5 h-5 text-red-700 flex-shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Users className="w-6 h-6" />
        Employee Balances
      </h2>

      {employees.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600">No employees with balances yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {employees.map((employee, index) => (
            <div
              key={employee.account_id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center font-bold text-gray-900">
                  {index + 1}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {employee.account_id.split('.')[0]}
                  </p>
                  <p className="text-xs text-gray-500 font-mono">
                    {employee.account_id}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-yellow-500">
                  {employee.balance}
                </p>
                <p className="text-xs text-gray-500">SHINE</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={async () => {
          try {
            setLoading(true);
            setError(null);
            const leaderboard = await viewContractMethod('get_leaderboard', {
              limit: 20,
            });
            if (Array.isArray(leaderboard)) {
              const employeeList: EmployeeBalance[] = leaderboard.map(([account_id, balance]: [string, number]) => ({
                account_id,
                balance,
              }));
              setEmployees(employeeList);
            }
          } catch (err: any) {
            console.error('Error refreshing employees:', err);
            setError(err.message || 'Failed to refresh');
          } finally {
            setLoading(false);
          }
        }}
        disabled={loading}
        className={`mt-4 w-full px-4 py-2 font-semibold rounded-lg transition-colors ${
          loading
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
            : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
        }`}
      >
        {loading ? (
          <>
            <RefreshCw className="w-4 h-4 inline mr-2 animate-spin" />
            Refreshing...
          </>
        ) : (
          <>
            <RefreshCw className="w-4 h-4 inline mr-2" />
            Refresh
          </>
        )}
      </button>
    </div>
  );
}
