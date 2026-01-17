'use client';

import { setupWalletSelector } from '@near-wallet-selector/core';
import { setupModal } from '@near-wallet-selector/modal-ui';
import { setupMyNearWallet } from '@near-wallet-selector/my-near-wallet';
import { setupNearWallet } from '@near-wallet-selector/near-wallet';
import { NEAR_CONFIG } from './config';
import type { WalletSelector, AccountState } from '@near-wallet-selector/core';
import type { WalletSelectorModal } from '@near-wallet-selector/modal-ui';

let selector: WalletSelector;
let modal: WalletSelectorModal;

export async function initWalletSelector(): Promise<WalletSelector> {
  if (selector) {
    return selector;
  }

  selector = await setupWalletSelector({
    network: NEAR_CONFIG.networkId,
    modules: [
      setupMyNearWallet(),
      setupNearWallet(),
    ],
  });

  // Setup modal without contractId for now
  // We'll request contract access when making contract calls
  modal = setupModal(selector, {});

  return selector;
}

export function getWalletSelector(): WalletSelector | null {
  return selector || null;
}

export function getModal(): WalletSelectorModal | null {
  return modal || null;
}

export async function getAccounts(): Promise<AccountState[]> {
  if (!selector) {
    await initWalletSelector();
  }
  return selector.store.getState().accounts;
}

export async function getAccountId(): Promise<string | null> {
  const accounts = await getAccounts();
  return accounts.length > 0 ? accounts[0].accountId : null;
}
