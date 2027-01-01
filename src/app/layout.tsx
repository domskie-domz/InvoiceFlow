import "./globals.css"; import { StoreProvider } from "@/lib/store";
export const metadata = { title: "InvoiceFlow — Create invoices. Track payments. Get paid faster.", description: "Invoice creation, client management, payment tracking and automated reminders for freelancers and small businesses.", icons: { icon: "/favicon.svg" } };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body><StoreProvider>{children}</StoreProvider></body></html>; }
