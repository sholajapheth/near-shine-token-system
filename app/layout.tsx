import type { Metadata } from "next";
import "./globals.css";
import "@near-wallet-selector/modal-ui/styles.css";
import { WalletProvider } from "@/components/WalletProvider";
import { ShineProvider } from "@/contexts/ShineContext";

export const metadata: Metadata = {
  title: "MTN SHINE Rewards",
  description: "Transform recognition into real rewards with SHINE tokens",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <ShineProvider>{children}</ShineProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
