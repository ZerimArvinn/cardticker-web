"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faMobileScreen, faPlus, faDiamond, faUser, faKey, faWandSparkles } from "@fortawesome/free-solid-svg-icons";

export function Navigation() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const navItems = [
    { href: "/", label: "Home", icon: faHouse },
    { href: "/feed", label: "Feed", icon: faMobileScreen },
    { href: "/t/new", label: "Create", icon: faPlus },
  ];

  // Check for hide-header class on body
  useEffect(() => {
    const checkHeaderVisibility = () => {
      setIsVisible(!document.body.classList.contains('hide-header'));
    };

    // Check immediately
    checkHeaderVisibility();

    // Use MutationObserver to watch for class changes on body
    const observer = new MutationObserver(checkHeaderVisibility);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class']
    });

    return () => observer.disconnect();
  }, []);

  // Reset visibility when leaving feed page
  useEffect(() => {
    if (pathname !== '/feed') {
      setIsVisible(true);
      document.body.classList.remove('hide-header');
    }
  }, [pathname]);

  // Fetch notification count
  useEffect(() => {
    if (user) {
      loadNotificationCount();
    }
  }, [user]);

  const loadNotificationCount = async () => {
    try {
      const { fetchAuthSession } = await import('aws-amplify/auth');
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) return;

      const API_BASE_URL = typeof window !== 'undefined'
        ? `http://${window.location.hostname}:8000`
        : 'http://localhost:8000';

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      const response = await fetch(`${API_BASE_URL}/api/users/me/received-proposals`, { headers });

      if (response.ok) {
        const data = await response.json();
        // Count only pending/submitted proposals
        const pendingCount = data.filter((p: any) => p.status === 'pending' || p.status === 'submitted').length;
        setNotificationCount(pendingCount);
      }
    } catch (error) {
      console.error('Failed to load notification count:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setShowUserMenu(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <nav className={`
      fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm
      ${isVisible ? 'translate-y-0' : '-translate-y-full'}
    `}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <FontAwesomeIcon icon={faDiamond} className="text-2xl text-orange-600 group-hover:text-orange-500 transition-all" />
            <span className="text-xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent group-hover:from-orange-500 group-hover:to-red-500 transition-all">
              CardTicker
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href === "/feed" && pathname.startsWith("/feed"));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg font-medium text-sm sm:text-base
                    transition-all duration-200
                    ${isActive
                      ? "bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md"
                      : "text-gray-700 hover:bg-gray-100 hover:text-orange-600"
                    }
                  `}
                >
                  <FontAwesomeIcon icon={item.icon} className="text-lg sm:text-xl" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}

            {/* Auth Section */}
            {!loading && (
              <>
                {user ? (
                  <div className="relative ml-2">
                    <button
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg font-medium text-sm sm:text-base text-gray-700 hover:bg-gray-100 transition-all relative"
                    >
                      <FontAwesomeIcon icon={faUser} className="text-lg sm:text-xl" />
                      <span className="hidden sm:inline">{user.name || user.email}</span>
                      {notificationCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                          {notificationCount > 9 ? '9+' : notificationCount}
                        </span>
                      )}
                    </button>

                    {showUserMenu && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                        <div className="px-4 py-2 border-b border-gray-200">
                          <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-500 truncate">{user.email}</p>
                        </div>
                        <Link
                          href="/notifications"
                          onClick={() => setShowUserMenu(false)}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-between"
                        >
                          <span>Notifications</span>
                          {notificationCount > 0 && (
                            <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                              {notificationCount > 9 ? '9+' : notificationCount}
                            </span>
                          )}
                        </Link>
                        <Link
                          href="/profile"
                          onClick={() => setShowUserMenu(false)}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          My Profile
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 ml-2">
                    <Link
                      href="/auth/login"
                      className="px-3 sm:px-4 py-2 rounded-lg font-medium text-sm sm:text-base text-gray-700 hover:bg-gray-100 transition-all"
                    >
                      <span className="hidden sm:inline">Sign In</span>
                      <FontAwesomeIcon icon={faKey} className="sm:hidden" />
                    </Link>
                    <Link
                      href="/auth/signup"
                      className="px-3 sm:px-4 py-2 rounded-lg font-medium text-sm sm:text-base bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 transition-all shadow-md"
                    >
                      <span className="hidden sm:inline">Sign Up</span>
                      <FontAwesomeIcon icon={faWandSparkles} className="sm:hidden" />
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

