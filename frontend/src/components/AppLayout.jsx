import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, ArrowLeftRight, BarChart3, Landmark, LayoutDashboard, Target,
  Leaf, LogOut, Menu, Plus, WalletCards, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/budget", label: "Budgets", icon: WalletCards },
  { to: "/goals", label: "Financial Goals", icon: Target },
  { to: "/schemes", label: "Government schemes", icon: Landmark },
  { to: "/reports", label: "Reports", icon: Activity },
];

const titleByPath = [
  ["/", "Overview"],
  ["/transactions", "Transactions"],
  ["/analytics", "Analytics"],
  ["/budget", "Budget planning"],
  ["/goals", "Financial Goals"],
  ["/schemes", "Government schemes"],
  ["/reports", "Reports"],
];

function SidebarContent({ onNavigate, user, onLogout }) {
  return (
    <div className="flex h-full flex-col px-4 pb-5 pt-6">
      <NavLink to="/" onClick={onNavigate} className="mb-10 flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#2c7456] text-white"><Leaf size={21} fill="currentColor" /></div>
        <span className="text-[20px] font-bold tracking-tight text-white">Spend<span className="text-[#8fceaa]">Wise</span></span>
      </NavLink>
      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-[#8fa99b]">Workspace</p>
      <nav className="space-y-1">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? "bg-[#285743] text-white shadow-sm" : "text-[#b8c8bf] hover:bg-[#204c3c] hover:text-white"}`}>
            <Icon size={18} strokeWidth={1.8} /><span className="flex-1">{label}</span>
            {to === "/transactions" && <span className="rounded-md bg-[#345f4d] px-1.5 py-0.5 text-[10px] text-[#d9e7de]">All</span>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-8 rounded-2xl border border-[#ffffff16] bg-[#ffffff0b] p-4">
        <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#d3eddd] text-forest"><Leaf size={16} /></div>
        <p className="text-sm font-semibold text-white">Mindful money</p>
        <p className="mt-1 text-xs leading-5 text-[#b8c8bf]">Small steps today make a brighter financial future.</p>
      </div>
      <div className="mt-auto border-t border-[#ffffff1a] pt-4">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#d8ebdf] text-xs font-bold text-forest">SW</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{user?.email}</p><p className="text-[11px] capitalize text-[#a6b9ae]">{user?.role || "Personal account"}</p></div>
        </div>
        <button type="button" onClick={onLogout} className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#b8c8bf] transition hover:bg-[#204c3c] hover:text-white"><LogOut size={15} />Sign out</button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const signOut = () => { logout(); navigate("/login", { replace: true }); };
  const title = titleByPath.find(([path]) => path === "/" ? location.pathname === path : location.pathname.startsWith(path))?.[1] || "SpendWise";

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] bg-forest lg:block"><SidebarContent user={user} onLogout={signOut} /></aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close menu backdrop" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} /><aside className="relative h-full w-[270px] bg-forest"><button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-4 top-5 text-white"><X size={19} /></button><SidebarContent user={user} onLogout={signOut} onNavigate={() => setOpen(false)} /></aside></div>}
      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-[#e9eeea] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink hover:bg-canvas lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
            <div><p className="text-sm font-semibold text-ink">{title}</p><p className="hidden text-[11px] text-muted sm:block">A clearer view of your money</p></div>
          </div>
          <div className="flex items-center gap-3">
            <NavLink to="/transactions/new" className="inline-flex items-center gap-2 rounded-xl bg-forest px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#205b47] sm:text-sm"><Plus size={16} /> <span className="hidden sm:inline">Add transaction</span><span className="sm:hidden">Add</span></NavLink>
            <div className="hidden h-8 w-px bg-[#e8ede9] sm:block" />
            <div className="hidden items-center gap-2 sm:flex"><div className="grid h-8 w-8 place-items-center rounded-full bg-mint text-xs font-bold text-forest">{user?.email?.[0]?.toUpperCase() || "S"}</div><span className="max-w-[180px] truncate text-xs font-semibold text-[#526158]">{user?.email}</span></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9"><Outlet /></main>
        <footer className="px-8 pb-6 text-center text-[11px] text-[#9aa69e]">SpendWise · Your money, made clearer.</footer>
      </div>
    </div>
  );
}
