// ADDED (mobile nav): business-switcher logic shared by the desktop Sidebar and the phone More sheet
// (moved out of Sidebar.jsx; behavior unchanged).
import { useState } from "react";
import { useBusiness } from "../../context/BusinessContext";

// Get business initials for icon
export const getBusinessInitials = (name) => {
  if (!name) return "?";
  const words = name.split(" ");
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

// Show a search box once there are this many businesses
export const BUSINESS_SEARCH_THRESHOLD = 5;

const useBusinessSwitcher = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const {
    selectedBusiness,
    businesses,
    loading: businessesLoading,
    selectBusiness,
  } = useBusiness();

  // Filter businesses based on search
  const filteredBusinesses = businesses.filter((business) =>
    business.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return {
    selectedBusiness,
    businesses,
    businessesLoading,
    selectBusiness,
    searchTerm,
    setSearchTerm,
    filteredBusinesses,
  };
};

export default useBusinessSwitcher;
