import Sidebar from "./Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50" suppressHydrationWarning>
      <div className="flex-1 w-full">{children}</div>
    </div>
  );
}
