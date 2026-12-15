import { useCallback, useEffect, useState } from "react";
import { checkWalletRoles, connectSepoliaWallet } from "../services/contract";

export function useWallet(showToast) {
  const [account, setAccount] = useState("");
  const [isIssuer, setIsIssuer] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [walletError, setWalletError] = useState("");

  const syncRoles = useCallback(async (address) => {
    try {
      const roles = await checkWalletRoles(address);
      setIsIssuer(roles.isIssuer);
      setIsAdmin(roles.isAdmin);
    } catch {
      setIsIssuer(false);
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setAccount("");
        setIsIssuer(false);
        setIsAdmin(false);
      } else {
        setAccount(accounts[0]);
        syncRoles(accounts[0]);
      }
    };

    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          syncRoles(accounts[0]);
        }
      })
      .catch(() => {});

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    return () =>
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
  }, [syncRoles]);

  const connectWallet = useCallback(async () => {
    setWalletError("");
    try {
      const address = await connectSepoliaWallet();
      setAccount(address);
      await syncRoles(address);
      showToast?.("Dompet MetaMask terhubung ke Sepolia", "success");
    } catch (err) {
      setWalletError(
        err.shortMessage || err.message || "Gagal menghubungkan dompet.",
      );
    }
  }, [syncRoles, showToast]);

  return {
    account,
    isIssuer,
    isAdmin,
    walletError,
    clearWalletError: () => setWalletError(""),
    connectWallet,
  };
}
