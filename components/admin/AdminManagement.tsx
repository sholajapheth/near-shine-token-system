'use client';

import { useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { callContractMethod } from '@/lib/contract/calls';
import { Users, Plus, X, Check } from 'lucide-react';

export function AdminManagement() {
  const { accountId } = useWallet();
  const [newAdmin, setNewAdmin] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || adding) return;

    if (!newAdmin.trim()) {
      setError('Please enter a valid account ID');
      return;
    }

    setAdding(true);
    setError(null);
    setSuccess(null);

    try {
      await callContractMethod('add_admin', {
        new_admin: newAdmin.trim(),
      });

      setSuccess(`${newAdmin.trim()} is now an admin!`);
      setNewAdmin('');
    } catch (err: any) {
      console.error('Add admin failed:', err);
      setError(err.message || 'Failed to add admin');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Users className="w-6 h-6" />
        Admin Management
      </h2>

      <form onSubmit={handleAddAdmin} className="space-y-4">
        <div>
          <label htmlFor="newAdmin" className="block text-sm font-semibold text-gray-700 mb-2">
            New Admin Account ID
          </label>
          <input
            id="newAdmin"
            type="text"
            value={newAdmin}
            onChange={(e) => setNewAdmin(e.target.value)}
            placeholder="e.g., new-admin.testnet"
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none"
            disabled={adding}
            required
          />
        </div>

        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 flex items-center gap-2">
            <X className="w-5 h-5 text-red-700 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 flex items-center gap-2">
            <Check className="w-5 h-5 text-green-700 flex-shrink-0" />
            <p className="text-green-700 text-sm">{success}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={adding}
          className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${
            adding
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600 text-white'
          }`}
        >
          {adding ? (
            'Adding...'
          ) : (
            <>
              <Plus className="w-4 h-4 inline mr-2" />
              Add Admin
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          <strong>Current Admin:</strong> <span className="font-mono">{accountId}</span>
        </p>
      </div>
    </div>
  );
}
