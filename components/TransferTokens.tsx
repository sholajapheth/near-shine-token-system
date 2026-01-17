"use client";

import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { callContractMethod } from "@/lib/contract/calls";
import { useShine } from "@/contexts/ShineContext";
import { ArrowRight, X, Check, Send } from "lucide-react";

export function TransferTokens() {
  const { accountId } = useWallet();
  const { balance, refresh } = useShine();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || transferring) return;

    const amountNum = parseInt(amount, 10);
    if (!recipient || !amountNum || amountNum <= 0) {
      setError("Please fill in all fields with valid values");
      return;
    }

    // Validate recipient is not self
    if (recipient.trim() === accountId) {
      setError("Cannot transfer tokens to yourself");
      return;
    }

    // Validate sufficient balance
    if (amountNum > balance) {
      setError(`Insufficient balance. You have ${balance} SHINE`);
      return;
    }

    setTransferring(true);
    setError(null);
    setSuccess(null);

    try {
      await callContractMethod("transfer", {
        recipient: recipient.trim(),
        amount: amountNum,
      });

      const recipientAccount = recipient.trim();
      setSuccess(
        `Successfully transferred ${amountNum} SHINE to ${recipientAccount}!`
      );
      setRecipient("");
      setAmount("");

      // Refresh balance after transfer
      await refresh();
    } catch (err: any) {
      console.error("Transfer failed:", err);
      const errorMessage = err.message || "Failed to transfer tokens";

      // Check if contract method doesn't exist (contract not redeployed)
      if (
        errorMessage.includes("MethodNotFound") ||
        errorMessage.includes("MethodResolveError") ||
        errorMessage.includes("wasm execution failed")
      ) {
        setError(
          "Transfer feature not available yet. Contract needs to be redeployed with the new transfer method."
        );
      } else {
        setError(errorMessage);
      }
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Send className="w-6 h-6" />
        Transfer SHINE Tokens
      </h2>

      <div className="mb-6 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg">
        <p className="text-sm text-gray-700">
          <span className="font-semibold">Your Balance:</span>{" "}
          <span className="text-2xl font-bold text-yellow-600">{balance}</span>{" "}
          <span className="text-gray-600">SHINE</span>
        </p>
      </div>

      <form onSubmit={handleTransfer} className="space-y-4">
        <div>
          <label
            htmlFor="recipient"
            className="block text-sm font-semibold text-gray-700 mb-2"
          >
            Recipient Account ID
          </label>
          <input
            id="recipient"
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g., mtn-test-employee.testnet"
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none text-black"
            disabled={transferring}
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
            max={balance}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none text-black"
            disabled={transferring}
            required
          />
          {balance > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Maximum: {balance} SHINE
            </p>
          )}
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
          disabled={transferring || balance === 0}
          className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
            transferring || balance === 0
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-yellow-400 hover:bg-yellow-500 text-gray-900"
          }`}
        >
          {transferring ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
              Transferring...
            </>
          ) : (
            <>
              <ArrowRight className="w-4 h-4" />
              Transfer Tokens
            </>
          )}
        </button>
      </form>
    </div>
  );
}
