'use client';

import { useWallet } from '@/hooks/useWallet';
import { useAdmin } from '@/hooks/useAdmin';
import { WalletButton } from '@/components/WalletButton';
import { MintTokensForm } from '@/components/admin/MintTokensForm';
import { AdminManagement } from '@/components/admin/AdminManagement';
import { EmployeeList } from '@/components/admin/EmployeeList';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Shield, XCircle } from 'lucide-react';

export default function AdminPage() {
  const { accountId, loading: walletLoading, isSignedIn } = useWallet();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const router = useRouter();

  useEffect(() => {
    if (!walletLoading && !isSignedIn) {
      router.push('/');
    }
  }, [walletLoading, isSignedIn, router]);

  if (walletLoading || adminLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin portal...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return null; // Will redirect
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 p-8">
        <div className="max-w-4xl mx-auto">
          <header className="bg-white rounded-2xl shadow-lg p-6 mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  <Shield className="w-8 h-8" />
                  Admin Portal
                </h1>
                <p className="text-gray-600 mt-1">Access Restricted</p>
              </div>
              <WalletButton />
            </div>
          </header>

          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="flex justify-center mb-4">
              <XCircle className="w-16 h-16 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Access Denied
            </h2>
            <p className="text-gray-600 mb-6">
              You need admin privileges to access this portal.
            </p>
            <p className="text-sm text-gray-500">
              Connected as: <span className="font-mono">{accountId}</span>
            </p>
            <button
              onClick={() => router.push('/dashboard')}
              className="mt-6 px-6 py-3 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-semibold rounded-lg transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                <Shield className="w-8 h-8" />
                Admin Portal
              </h1>
              <p className="text-gray-600 mt-1">
                Welcome, {accountId?.split('.')[0]}!
              </p>
            </div>
            <div className="flex gap-4 items-center">
              <button
                onClick={() => router.push('/dashboard')}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-lg transition-colors"
              >
                Employee Dashboard
              </button>
              <WalletButton />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Mint Tokens */}
          <div className="lg:col-span-2">
            <MintTokensForm />
          </div>

          {/* Admin Management */}
          <div>
            <AdminManagement />
          </div>

          {/* Employee List */}
          <div>
            <EmployeeList />
          </div>
        </div>
      </div>
    </div>
  );
}
