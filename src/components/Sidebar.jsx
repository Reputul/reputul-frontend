import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Zap } from "lucide-react";
// CHANGED (mobile nav): nav list, active-route rule and business-switcher logic are shared with BottomTabBar
import { navigationGroups, isNavPathActive } from "./navigation/navItems";
import useBusinessSwitcher, { getBusinessInitials, BUSINESS_SEARCH_THRESHOLD } from "./navigation/useBusinessSwitcher";
import usePersistentBoolean, { SIDEBAR_COLLAPSED_KEY } from "./navigation/usePersistentState";

const Sidebar = () => {
  // CHANGED (mobile nav): remembered in localStorage so collapsing survives page changes
  const [isCollapsed, setIsCollapsed] = usePersistentBoolean(SIDEBAR_COLLAPSED_KEY, false);
  const [isBusinessDropdownOpen, setIsBusinessDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  // CHANGED (mobile nav): search term, filtering and business list come from the shared hook
  const {
    selectedBusiness,
    businesses,
    businessesLoading,
    selectBusiness,
    searchTerm,
    setSearchTerm,
    filteredBusinesses,
  } = useBusinessSwitcher();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsBusinessDropdownOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setSearchTerm]);

  // CHANGED (mobile nav): same rule, now shared in navItems.jsx
  const isActive = (path) => isNavPathActive(location.pathname, path);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // CHANGED (mobile nav): filteredBusinesses and getBusinessInitials moved to navigation/useBusinessSwitcher.js

  // CHANGED (mobile nav): the navigation list moved to navigation/navItems.jsx (shared with the phone tab bar)

  return (
    <div
      className={`bg-slate-900 h-screen flex flex-col transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* NEW: Business Selector Header (replaces logo) */}
      <div className="p-4 border-b border-slate-800">
        <div className="relative" ref={dropdownRef}>
          {/* Business Selector Button */}
          <button
            onClick={() => setIsBusinessDropdownOpen(!isBusinessDropdownOpen)}
            className={`w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-slate-800 transition-all duration-200 ${
              isBusinessDropdownOpen ? "bg-slate-800" : ""
            }`}
            disabled={businessesLoading || businesses.length === 0}
          >
            {/* Business Icon */}
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold">
              {businessesLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : selectedBusiness ? (
                getBusinessInitials(selectedBusiness.name)
              ) : (
                "?"
              )}
            </div>

            {/* Business Name (hidden when collapsed) */}
            {!isCollapsed && (
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {businessesLoading
                    ? "Loading..."
                    : selectedBusiness
                    ? selectedBusiness.name
                    : "No Business"}
                </p>
                {selectedBusiness && (
                  <p className="text-xs text-slate-400 truncate">
                    {selectedBusiness.industry || "Business"}
                  </p>
                )}
              </div>
            )}

            {/* Dropdown Arrow (hidden when collapsed or loading) */}
            {!isCollapsed && !businessesLoading && businesses.length > 0 && (
              <svg
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  isBusinessDropdownOpen ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            )}
          </button>

          {/* Business Dropdown Menu */}
          {isBusinessDropdownOpen && !isCollapsed && businesses.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 rounded-lg shadow-2xl border border-slate-700 z-50 max-h-96 overflow-hidden flex flex-col">
              {/* Search Input (only show if 5+ businesses) */}
              {businesses.length >= BUSINESS_SEARCH_THRESHOLD && ( /* CHANGED (mobile nav): shared constant, still 5 */
                <div className="p-2 border-b border-slate-700">
                  <input
                    type="text"
                    placeholder="Search businesses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 text-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              {/* Business List */}
              <div className="overflow-y-auto max-h-64">
                {filteredBusinesses.length > 0 ? (
                  filteredBusinesses.map((business) => (
                    <button
                      key={business.id}
                      onClick={() => {
                        selectBusiness(business);
                        setIsBusinessDropdownOpen(false);
                        setSearchTerm("");
                      }}
                      className={`w-full flex items-center space-x-3 p-3 hover:bg-slate-700 transition-colors ${
                        selectedBusiness?.id === business.id
                          ? "bg-slate-700"
                          : ""
                      }`}
                    >
                      {/* Business Icon */}
                      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
                        {getBusinessInitials(business.name)}
                      </div>

                      {/* Business Info */}
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {business.name}
                        </p>
                        {business.industry && (
                          <p className="text-xs text-slate-400 truncate">
                            {business.industry}
                          </p>
                        )}
                      </div>

                      {/* Checkmark if selected */}
                      {selectedBusiness?.id === business.id && (
                        <svg
                          className="w-5 h-5 text-blue-500 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-slate-400 text-sm">
                    No businesses found
                  </div>
                )}
              </div>

              {/* Add New Business Button */}
              <div className="p-2 border-t border-slate-700">
                <Link
                  to="/dashboard"
                  onClick={() => {
                    setIsBusinessDropdownOpen(false);
                    setSearchTerm("");
                    // TODO: Open Add Business Modal
                  }}
                  className="w-full flex items-center space-x-2 p-2 text-blue-400 hover:bg-slate-700 rounded-md transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  <span className="text-sm font-medium">Add New Business</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Collapse Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          // ADDED (mobile nav): the icon-only toggle had no accessible name
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!isCollapsed}
          className="mt-3 w-full p-2 hover:bg-slate-800 rounded-lg transition-colors flex items-center justify-center text-slate-400 hover:text-white"
        >
          <svg
            className={`w-5 h-5 transition-transform duration-300 ${
              isCollapsed ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={
                isCollapsed
                  ? "M13 5l7 7-7 7M5 5l7 7-7 7"
                  : "M11 19l-7-7 7-7m8 14l-7-7 7-7"
              }
            />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {navigationGroups.map((group, groupIndex) => (
          <div key={groupIndex} className="mb-6">
            {!isCollapsed && (
              <div className="px-4 mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {group.title}
                </span>
              </div>
            )}
            <div className="space-y-1 px-2">
              {group.items.map((item, itemIndex) => (
                <Link
                  key={itemIndex}
                  to={item.path}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative ${
                    isActive(item.path)
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/50"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                  title={isCollapsed ? item.name : ""}
                >
                  <svg
                    className="w-5 h-5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {item.icon}
                  </svg>
                  {!isCollapsed && (
                    <>
                      <span className="flex-1 font-medium">{item.name}</span>
                      {item.badge && (
                        <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                  {isCollapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-sm rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                      {item.name}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile Section */}
      <div className="p-4 border-t border-slate-800">
        <div
          className={`flex items-center ${
            isCollapsed ? "justify-center" : "space-x-3"
          } p-3 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer group`}
        >
          <div className="relative flex-shrink-0">
            <div className="bg-gradient-to-br from-purple-500 to-pink-600 w-10 h-10 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-sm">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-slate-900"></div>
          </div>

          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user?.name || "User"}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {user?.email || ""}
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                title="Logout"
              >
                <svg
                  className="w-5 h-5 text-slate-400 hover:text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
