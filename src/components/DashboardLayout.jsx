import React from 'react';
import Sidebar from './Sidebar';
import PlanBanner from './plan/PlanBanner'; // ADDED (plan limits)
// ADDED (mobile nav): phones get a bottom tab bar instead of the sidebar
import BottomTabBar from './BottomTabBar';
import useMediaQuery, { DESKTOP_QUERY } from './navigation/useMediaQuery';

const DashboardLayout = ({ children }) => {
  // ADDED (mobile nav): sidebar from `lg` (1024px) up, bottom tab bar below it
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);

  return (
    // CHANGED (mobile nav): on phones use the dynamic viewport height so the browser's toolbar doesn't hide
    // the bottom of the page (browsers without dvh ignore it and keep h-screen)
    <div className="flex h-screen bg-slate-50" style={isDesktop ? undefined : { height: '100dvh' }}>
      {/* CHANGED (mobile nav): sidebar only on desktop */}
      {isDesktop && (
        <div className="flex-shrink-0 z-40">
          <Sidebar />
        </div>
      )}
      
      <div className="flex-1 flex flex-col relative">
        {/* REMOVED: Empty header section */}

        <div 
          // CHANGED (mobile nav): on phones, bottom padding keeps the last content above the fixed tab bar
          // (56px = TAB_BAR_HEIGHT, plus the safe-area inset)
          className={`absolute top-0 bottom-0 left-0 right-0 overflow-y-scroll bg-slate-50${
            isDesktop ? '' : ' pb-[calc(56px+env(safe-area-inset-bottom))]'
          }`}
          style={{ 
            WebkitOverflowScrolling: 'touch',
            overscrollBehavior: 'contain'
          }}
          data-testid="dashboard-scroll-area"
        >
          {/* ADDED (plan limits): trial / expired / payment / SMS usage banner (hidden when nothing to say) */}
          <PlanBanner />
          {children}
        </div>
      </div>

      {/* ADDED (mobile nav) */}
      {!isDesktop && <BottomTabBar />}
    </div>
  );
};

export default DashboardLayout;
