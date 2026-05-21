import { createContext, useContext, ReactNode } from "react";
import { useSearch, useLocation } from "wouter";

interface GlobalFilters {
  from: string | undefined;
  to: string | undefined;
  bank: string | undefined;
  processor: string | undefined;
  actualsOnly: boolean;
}

interface GlobalFiltersContextType {
  filters: GlobalFilters;
  setFilter: (key: keyof GlobalFilters, value: any) => void;
}

const GlobalFiltersContext = createContext<GlobalFiltersContextType | undefined>(undefined);

export function GlobalFiltersProvider({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);

  const filters: GlobalFilters = {
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    bank: searchParams.get("bank") || undefined,
    processor: searchParams.get("processor") || undefined,
    actualsOnly: searchParams.get("actualsOnly") === "true",
  };

  const setFilter = (key: keyof GlobalFilters, value: any) => {
    const newParams = new URLSearchParams(searchString);
    if (value === undefined || value === "" || value === false) {
      newParams.delete(key);
    } else {
      newParams.set(key, String(value));
    }
    navigate(`${location}?${newParams.toString()}`);
  };

  return (
    <GlobalFiltersContext.Provider value={{ filters, setFilter }}>
      {children}
    </GlobalFiltersContext.Provider>
  );
}

export function useGlobalFilters() {
  const context = useContext(GlobalFiltersContext);
  if (!context) {
    throw new Error("useGlobalFilters must be used within GlobalFiltersProvider");
  }
  return context;
}
