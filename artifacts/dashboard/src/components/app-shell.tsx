import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  Building2,
  Users,
  Store,
  LineChart,
  BarChart3,
  MapPin,
  ShieldAlert,
  FileText,
  Settings,
  UserCog,
  LogOut,
  Moon,
  Sun,
  Menu,
  CreditCard
} from "lucide-react";
import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import { useGlobalFilters } from "./global-filters";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Executive Overview", icon: LayoutDashboard },
    ],
  },
  {
    label: "Drill-down",
    items: [
      { href: "/banks", label: "Banks", icon: Building2 },
      { href: "/associations", label: "Associations", icon: Users },
      { href: "/merchants", label: "Merchants", icon: Store },
    ],
  },
  {
    label: "Analytics",
    items: [
      { href: "/fee-analysis", label: "Fee Analysis", icon: CreditCard },
      { href: "/trends", label: "Trends", icon: LineChart },
      { href: "/geography", label: "Geography", icon: MapPin },
      { href: "/data-quality", label: "Data Quality", icon: ShieldAlert },
    ],
  },
  {
    label: "Reports",
    items: [
      { href: "/reports", label: "All Reports", icon: FileText },
    ],
  },
  {
    label: "Admin",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/users", label: "Users", icon: UserCog },
      { href: "/roles", label: "Roles", icon: ShieldAlert },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();
  const { data: user } = useGetCurrentUser();
  const logout = useLogout();
  const { filters, setFilter } = useGlobalFilters();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card flex flex-col hidden md:flex shrink-0">
        <div className="h-16 flex items-center px-6 border-b shrink-0">
          <span className="font-bold text-lg tracking-tight text-primary">Paynuity Analytics</span>
        </div>
        <div className="flex-1 overflow-auto py-4">
          <nav className="space-y-6 px-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  {group.label}
                </h4>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                    return (
                      <Link key={item.href} href={item.href}>
                        <div
                          className={`flex items-center gap-3 px-2 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground hover:bg-muted"
                          }`}
                        >
                          <item.icon className="w-4 h-4" />
                          {item.label}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 border-b bg-card flex items-center justify-between px-4 sm:px-6 shrink-0 z-10">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            
            <div className="hidden sm:flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch 
                  id="actuals-only" 
                  checked={filters.actualsOnly}
                  onCheckedChange={(c) => setFilter("actualsOnly", c)}
                />
                <Label htmlFor="actuals-only" className="text-sm font-medium cursor-pointer">Actuals Only</Label>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 pl-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden sm:flex flex-col items-start text-left">
                      <span className="text-sm font-medium leading-none">{user.name}</span>
                      <span className="text-xs text-muted-foreground leading-none mt-1">{(user as any).roleName ?? (user as any).role}</span>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout.mutate()}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
