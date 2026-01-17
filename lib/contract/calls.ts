'use client';

import { getWalletSelector } from '@/lib/near/wallet';
import { NEAR_CONFIG } from '@/lib/near/config';
import type { WalletSelector } from '@near-wallet-selector/core';
import { functionCall } from 'near-api-js/lib/transaction';

export async function callContractMethod(
  methodName: string,
  args: Record<string, any>,
  gas?: string,
  deposit?: string
): Promise<any> {
  const selector = getWalletSelector();
  if (!selector) {
    throw new Error('Wallet not connected');
  }

  const wallet = await selector.wallet();
  if (!wallet) {
    throw new Error('No wallet selected');
  }

  // Serialize args to bytes for FunctionCall action
  const argsJson = JSON.stringify(args);
  const argsBytes = new TextEncoder().encode(argsJson);

  const result = await wallet.signAndSendTransaction({
    signerId: selector.store.getState().accounts[0]?.accountId || '',
    receiverId: NEAR_CONFIG.contractName,
    actions: [
      functionCall(
        methodName,
        argsBytes,
        BigInt(gas || '30000000000000'),
        BigInt(deposit || '0')
      ),
    ],
  });

  return result;
}

export async function viewContractMethod(
  methodName: string,
  args: Record<string, any> = {}
): Promise<any> {
  // Convert args to base64 (browser-compatible)
  const argsJson = JSON.stringify(args);
  const argsBase64 = btoa(unescape(encodeURIComponent(argsJson)));

  // Use Next.js API route to proxy RPC calls (avoids CORS)
  const response = await fetch('/api/near/rpc', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'dontcare',
      method: 'query',
      params: {
        request_type: 'call_function',
        account_id: NEAR_CONFIG.contractName,
        method_name: methodName,
        args_base64: argsBase64,
        finality: 'final',
      },
    }),
  });

  // Parse response first (even if status is not OK)
  let data;
  try {
    data = await response.json();
  } catch (parseError) {
    // If JSON parsing fails, it's a network/server error
    throw new Error(`Failed to parse response: ${response.status} ${response.statusText}`);
  }

  // Check HTTP status errors
  if (!response.ok) {
    const errorMessage = data.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    const errorCode = data.error?.code || 'HTTP_ERROR';
    
    if (errorCode === 'RATE_LIMIT' || errorMessage.includes('Rate limit')) {
      const rateLimitError = new Error(errorMessage);
      (rateLimitError as any).code = 'RATE_LIMIT';
      throw rateLimitError;
    }
    
    throw new Error(errorMessage);
  }
  
  // Handle errors (from API route or NEAR RPC)
  if (data.error) {
    const errorMessage = data.error.message || 'RPC error';
    const errorCode = data.error.code || 'UNKNOWN_ERROR';
    
    // Log the full error for debugging
    console.error('RPC Error:', {
      code: errorCode,
      message: errorMessage,
      fullError: data.error
    });
    
    // Throw rate limit errors so context can handle backoff
    if (errorCode === 'RATE_LIMIT' || errorMessage.includes('Rate limit')) {
      const rateLimitError = new Error(errorMessage);
      (rateLimitError as any).code = 'RATE_LIMIT';
      throw rateLimitError;
    }
    
    throw new Error(errorMessage);
  }

  // Check if result exists and has no errors
  if (!data.result) {
    console.error('Invalid RPC response:', data);
    throw new Error('Invalid response from contract');
  }

  // Check for contract execution errors (MethodNotFound, etc.)
  if (data.result.error) {
    const errorMessage = data.result.error || 'Contract execution failed';
    const contractError = new Error(errorMessage);
    (contractError as any).code = 'CONTRACT_ERROR';
    (contractError as any).logs = data.result.logs || [];
    throw contractError;
  }

  // Check if result data exists
  if (!data.result.result) {
    console.error('RPC result missing data:', data);
    throw new Error('Invalid response from contract');
  }

  // Decode result (browser-compatible)
  // result.result can be either:
  // 1. A base64 string (for complex data)
  // 2. A byte array (for simple data like booleans, numbers)
  try {
    const resultData = data.result.result;
    
    // Check if it's already a byte array
    if (Array.isArray(resultData)) {
      // Convert byte array to string, then parse JSON
      const decodedString = String.fromCharCode(...resultData);
      try {
        return JSON.parse(decodedString);
      } catch {
        // If JSON parsing fails, try to parse as a number or boolean
        const str = decodedString.trim();
        if (str === 'true') return true;
        if (str === 'false') return false;
        const num = Number(str);
        if (!isNaN(num)) return num;
        return decodedString;
      }
    }
    
    // Otherwise, it's a base64 string - decode it
    const decoded = atob(resultData);
    return JSON.parse(decoded);
  } catch (decodeError: any) {
    console.error('Failed to decode RPC result:', decodeError, {
      result: data.result.result,
      resultType: Array.isArray(data.result.result) ? 'array' : typeof data.result.result,
      fullData: data
    });
    throw new Error(`Failed to decode contract response: ${decodeError.message}`);
  }
}
