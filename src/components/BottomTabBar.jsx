// ADDED (mobile nav): phone navigation (below `lg`). A fixed bottom tab bar with Inbox, Reviews, Ask and
// More; More opens a bottom sheet with the rest of the sidebar's links, the business switcher, Profile
// and Log out. The links come from the same list the desktop Sidebar uses (navigation/navItems.jsx).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Inbox, Star, Send, Menu, X, Check, User, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { allNavItems, MOBILE_TAB_PATHS, isNavPathActive } from "./navigation/navItems";
import useBusinessSwitcher, {
  getBusinessInitials,
  BUSINESS_SEARCH_THRESHOLD,
} from "./navigation/useBusinessSwitcher";

// Height of the bar, not counting the safe-area inset. DashboardLayout pads the scroll area by this much.
export const TAB_BAR_HEIGHT = 56;

const ICON_PROPS = { size: 22, strokeWidth: 1.75, "aria-hidden": true };

const TABS = [
  { label: "Inbox", to: "/dashboard", Icon: Inbox },
  { label: "Reviews", to: "/reviews", Icon: Star },
  // CHANGED (ask for review): the Ask tab opens the Ask form on Review Requests
  { label: "Ask", to: "/review-requests?ask=1", Icon: Send },
];

// Everything the sidebar has that isn't already a tab
const MORE_ITEMS = allNavItems.filter((item) => !MOBILE_TAB_PATHS.includes(item.path));

const tabClass = (active) =>
  `flex h-full min-h-[44px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium leading-4 ` +
  `focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D28D9] ` +
  (active ? "text-[#6D28D9]" : "text-[#64748B]");

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const BusinessSwitcher = () => {
  const {
    selectedBusiness,
    businesses,
    businessesLoading,
    selectBusiness,
    searchTerm,
    setSearchTerm,
    filteredBusinesses,
  } = useBusinessSwitcher();

  if (businessesLoading) {
    return (
      <div className="flex items-center gap-3 px-4 py-3" aria-busy="true" aria-label="Loading businesses">
        <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
      </div>
    );
  }

  if (businesses.length === 0) {
    return <p className="px-4 py-3 text-sm text-[#475569]">No business yet</p>;
  }

  return (
    <div>
      {businesses.length >= BUSINESS_SEARCH_THRESHOLD && (
        <div className="px-4 pb-2">
          <label htmlFor="more-sheet-business-search" className="sr-only">
            Search businesses
          </label>
          <input
            id="more-sheet-business-search"
            type="search"
            placeholder="Search businesses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#CBD5E1] px-3 text-base text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          />
        </div>
      )}
      <ul>
        {filteredBusinesses.length > 0 ? (
          filteredBusinesses.map((business) => {
            const selected = selectedBusiness?.id === business.id;
            return (
              <li key={business.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    selectBusiness(business);
                    setSearchTerm("");
                  }}
                  className={`flex min-h-[48px] w-full items-center gap-3 px-4 py-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D28D9] ${
                    selected ? "bg-[#F5F3FF]" : ""
                  }`}
                >
                  <span
                    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-xs font-semibold text-white"
                    aria-hidden="true"
                  >
                    {getBusinessInitials(business.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[#0F172A]">{business.name}</span>
                    {business.industry && (
                      <span className="block truncate text-xs text-[#64748B]">{business.industry}</span>
                    )}
                  </span>
                  {selected && <Check size={20} strokeWidth={1.75} className="text-[#6D28D9]" aria-hidden="true" />}
                </button>
              </li>
            );
          })
        ) : (
          <li className="px-4 py-3 text-sm text-[#475569]">No businesses found</li>
        )}
      </ul>
    </div>
  );
};

export const MoreSheet = ({ open, onClose }) => {
  const sheetRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Move focus into the sheet when it opens
  useEffect(() => {
    if (!open) return;
    const first = sheetRef.current?.querySelector(FOCUSABLE);
    first?.focus();
  }, [open]);

  // Trap Tab inside the sheet; Escape closes it
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = Array.from(sheetRef.current?.querySelectorAll(FOCUSABLE) || []);
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;

  const handleLogout = () => {
    onClose();
    logout();
    navigate("/login");
  };

  const rowClass = (active) =>
    `flex min-h-[48px] items-center gap-3 px-4 py-2 text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D28D9] ${
      active ? "bg-[#F5F3FF] font-semibold text-[#6D28D9]" : "text-[#0F172A]"
    }`;

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} data-testid="more-sheet-backdrop" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-sheet-title"
        className="reputul-sheet-up absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-[14px] bg-white"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          boxShadow: "0 8px 24px rgb(15 23 42 / 0.12)",
        }}
      >
        <div className="flex justify-center pt-2" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="flex items-center justify-between px-4 pb-1 pt-1">
          <h2 id="more-sheet-title" className="text-lg font-semibold text-[#0F172A]">
            More
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#475569] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
          >
            <X size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain pb-2">
          <section aria-labelledby="more-sheet-business" className="border-b border-[#E2E8F0] pb-2">
            <h3 id="more-sheet-business" className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Business
            </h3>
            <BusinessSwitcher />
          </section>

          <nav aria-label="More pages" className="border-b border-[#E2E8F0] py-2">
            <ul>
              {MORE_ITEMS.map((item) => {
                const active = isNavPathActive(location.pathname, item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={rowClass(active)}
                    >
                      <svg className="h-5 w-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        {item.icon}
                      </svg>
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <ul className="py-2">
            <li>
              <Link
                to="/profile"
                onClick={onClose}
                aria-current={location.pathname === "/profile" ? "page" : undefined}
                className={rowClass(location.pathname === "/profile")}
              >
                <User size={20} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block">Profile</span>
                  {user?.email && <span className="block truncate text-xs font-normal text-[#64748B]">{user.email}</span>}
                </span>
              </Link>
            </li>
            <li>
              <button type="button" onClick={handleLogout} className={`${rowClass(false)} w-full text-left`}>
                <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                Log out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

const BottomTabBar = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const location = useLocation();

  const closeMore = useCallback(() => {
    setMoreOpen(false);
    // Give focus back to the button that opened the sheet
    moreButtonRef.current?.focus();
  }, []);

  // Close the sheet if the route changes some other way (back button, link inside a page)
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const onMorePage = MORE_ITEMS.some((item) => isNavPathActive(location.pathname, item.path)) ||
    location.pathname === "/profile";

  return (
    <>
      <nav
        aria-label="Main"
        data-testid="bottom-tab-bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-4" style={{ height: TAB_BAR_HEIGHT }}>
          {TABS.map(({ label, to, Icon }) => (
            <li key={to}>
              {/* NavLink sets aria-current="page" on the active tab */}
              <NavLink to={to} className={({ isActive }) => tabClass(isActive)}>
                <Icon {...ICON_PROPS} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button
              ref={moreButtonRef}
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={tabClass(onMorePage || moreOpen)}
            >
              <Menu {...ICON_PROPS} />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet open={moreOpen} onClose={closeMore} />
    </>
  );
};

export default BottomTabBar;
