"use client";

import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { callContractMethod } from "@/lib/contract/calls";
import { useShine } from "@/hooks/useShine";
import { Coins, Sparkles, X, Check } from "lucide-react";

export function MintTokensForm() {
  const { accountId } = useWallet();
  const { refresh } = useShine();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [minting, setMinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || minting) return;

    const amountNum = parseInt(amount, 10);
    if (!recipient || !amountNum || amountNum <= 0 || !reason.trim()) {
      setError("Please fill in all fields with valid values");
      return;
    }

    setMinting(true);
    setError(null);
    setSuccess(null);

    try {
      await callContractMethod("mint_kudos", {
        recipient: recipient.trim(),
        amount: amountNum,
        reason: reason.trim(),
      });

      const recipientAccount = recipient.trim();
      setSuccess(
        `Successfully minted ${amountNum} SHINE tokens to ${recipientAccount}!`
      );
      setRecipient("");
      setAmount("");
      setReason("");

      // Refresh data if recipient is current user
      if (recipientAccount === accountId) {
        await refresh();
      }
    } catch (err: any) {
      console.error("Mint failed:", err);
      setError(err.message || "Failed to mint tokens");
    } finally {
      setMinting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Coins className="w-6 h-6" />
        Mint SHINE Tokens
      </h2>

      <form onSubmit={handleMint} className="space-y-4">
        <div>
          <label
            htmlFor="recipient"
            className="block text-sm font-semibold text-gray-700 mb-2"
          >
            Employee Account ID
          </label>
          <input
            id="recipient"
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g., mtn-test-employee.testnet"
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none text-black"
            disabled={minting}
            required
          />
        </div>

        <div>
          <label
            htmlFor="amount"
            className="block text-sm font-semibold text-gray-700 mb-2"
          >
            Amount (SHINE)
          </label>
          <input
            id="amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g., 10"
            min="1"
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none text-black"
            disabled={minting}
            required
          />
        </div>

        <div>
          <label
            htmlFor="reason"
            className="block text-sm font-semibold text-gray-700 mb-2"
          >
            Reason / Achievement
          </label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Outstanding performance on Q4 project"
            rows={3}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none resize-none text-black"
            disabled={minting}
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
          disabled={minting}
          className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${
            minting
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-yellow-400 hover:bg-yellow-500 text-gray-900"
          }`}
        >
          {minting ? (
            "Minting..."
          ) : (
            <>
              <Sparkles className="w-4 h-4 inline mr-2" />
              Mint Tokens
            </>
          )}
        </button>
      </form>
    </div>
  );
}
