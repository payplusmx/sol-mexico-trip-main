import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { Language } from "@/lib/i18n";
import { notificationService } from "@/lib/notification-service";
import { supabase } from "@/integrations/supabase/client";

// Pages
import { Home } from "@/pages/Home";
import { About } from "@/pages/About";
import { Services } from "@/pages/Services";
import { Packages } from "@/pages/Packages";
import { PackageDetail } from "@/pages/PackageDetail";
import { Destinations } from "@/pages/Destinations";
import { Contact } from "@/pages/Contact";
import { Auth } from "@/pages/Auth";
import { Booking } from "@/pages/Booking";
import { UserDashboard } from "@/components/orgazumfans/UserDashboard";
import { Admin } from "@/pages/Admin";
import { AdminLogin } from "@/pages/AdminLogin";
import NotFound from "@/pages/NotFound";
import Models from "@/pages/Models";
import ModelProfile from "@/pages/ModelProfile";
import Entrance from "@/pages/Entrance";
import Messages from "@/pages/Messages";
import { ExploreNow } from "@/pages/ExploreNow";

// Services Imports
import { HotelBookings } from "@/pages/services/HotelBookings";
import { CarRentals } from "@/pages/services/CarRentals";
import { AirportPickup } from "@/pages/services/AirportPickup";
import { TourGuides } from "@/pages/services/TourGuides";
import { TourPackages } from "@/pages/services/TourPackages";
import { AttractionTickets } from "@/pages/services/AttractionTickets";
import { TravelInsurance } from "@/pages/services/TravelInsurance";
import { PrivateTransportation } from "@/pages/services/PrivateTransportation";
import { BoatRentals } from "@/pages/services/BoatRentals";
import { AirbnbListings } from "@/pages/services/AirbnbListings";
import { Weddings } from "@/pages/services/Weddings";
import { Anniversaries } from "@/pages/services/Anniversaries";
import { Birthdays } from "@/pages/services/Birthdays";
import { BachelorParties } from "@/pages/services/BachelorParties";
import { RetirementParties } from "@/pages/services/RetirementParties";

// OrgazumFans Pages
import CreatorProfile from "@/pages/orgazumfans/CreatorProfile";
import CreatorsBrowse from "@/pages/orgazumfans/CreatorsBrowse";
import { CreatorDashboard } from "@/components/orgazumfans/CreatorDashboard";
import ContentUpload from "@/pages/orgazumfans/ContentUpload";
import PublicProfile from "@/pages/orgazumfans/PublicProfile"; // NEW: public profile view

// Communities & Candy Pages
import { CommunitiesBrowse } from "@/pages/CommunitiesBrowse";
import { CommunityDetail } from "@/pages/CommunityDetail";
import { CandyShop } from "@/pages/CandyShop";

// Layouts
import MainLayout from "@/components/layouts/MainLayout";
import AdminLayout from "@/components/layouts/AdminLayout";

// Notification Component
import { NotificationPanel } from "@/components/NotificationPanel";

function App() {
  const [language, setLanguage] = useState<Language>("en");
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  // Check if user has previously verified age
  useEffect(() => {
    const verified = localStorage.getItem("ageVerified");
    if (verified === "true") {
      setIsAgeVerified(true);
    }
    setIsLoading(false);
  }, []);

  // Initialize notifications for authenticated users
  useEffect(() => {
    let userId: string | null = null;

    const initNotifications = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      userId = user.id;
      console.log("[App] 🔔 Initializing notifications for user:", userId);

      // Subscribe to realtime notifications
      await notificationService.initialize(userId);

      // Get initial unread count
      const count = await notificationService.getUnreadCount(userId);
      setUnreadNotifications(count);
      console.log("[App] 📊 Initial unread count:", count);

      // Handle new notifications
      notificationService.onNotification = (notification) => {
        console.log("[App] 🔔 New notification received:", notification);
        setUnreadNotifications((prev) => prev + 1);

        const notificationToast = () => (
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="font-semibold">{notification.title}</p>
              <p className="text-sm text-gray-600">{notification.message}</p>
            </div>
          </div>
        );

        // @ts-ignore
        if (notification.priority === "urgent") {
          window.toast?.error(notificationToast());
        } else {
          // @ts-ignore
          window.toast?.info(notificationToast());
        }
      };

      // Handle notification updates (when marked as read)
      notificationService.onNotificationUpdate = (notification) => {
        if (notification.read) {
          setUnreadNotifications((prev) => Math.max(0, prev - 1));
        }
      };

      // Request browser notification permission
      const hasPermission =
        await notificationService.requestNotificationPermission();
      if (hasPermission) {
        console.log("[App] ✅ Browser notifications enabled");
      } else {
        console.log("[App] 🔕 Browser notifications denied");
      }
    };

    initNotifications();

    // Cleanup on unmount
    return () => {
      if (userId) {
        console.log("[App] 🔕 Unsubscribing from notifications");
        notificationService.unsubscribe();
      }
    };
  }, [isAgeVerified]);

  const handleAgeVerification = () => {
    localStorage.setItem("ageVerified", "true");
    setIsAgeVerified(true);
  };

  // Show loading state briefly
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[hsl(350,100%,95%)] to-[hsl(186,100%,95%)] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(350,100%,70%)]"></div>
      </div>
    );
  }

  // Show entrance page if not verified
  if (!isAgeVerified) {
    return <Entrance onConfirm={handleAgeVerification} />;
  }

  return (
    <>
      <Toaster position="top-right" richColors />

      {/* Notification Badge (Fixed Position) */}
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <button
          onClick={() => setShowNotifications(!showNotifications)}
          className="relative bg-white rounded-full p-3 shadow-lg hover:shadow-xl transition-all"
          aria-label="View notifications"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-6 h-6 text-gray-700"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v0.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
            />
          </svg>
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          )}
        </button>
      </div>

      {/* Notification Panel (Slide-in Drawer) */}
      {showNotifications && (
        <div className="fixed inset-0 z-40 flex justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black bg-opacity-30"
            onClick={() => setShowNotifications(false)}
          />

          {/* Drawer */}
          <div className="relative bg-white w-full max-w-md h-full overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center z-10">
              <h2 className="text-xl font-bold">Notifications</h2>
              <button
                onClick={() => setShowNotifications(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
                aria-label="Close notifications"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <NotificationPanel />
          </div>
        </div>
      )}

      <Routes>
        {/* Main Layout Routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home language={language} />} />
          <Route path="/about" element={<About language={language} />} />
          <Route path="/services" element={<Services language={language} />} />
          <Route path="/packages" element={<Packages language={language} />} />
          <Route path="/packages/:id" element={<PackageDetail language={language} />} />
          <Route path="/destinations" element={<Destinations language={language} />} />
          <Route path="/models" element={<Models />} />
          <Route path="/models/:id" element={<ModelProfile />} />
          <Route path="/contact" element={<Contact language={language} />} />
          <Route path="/booking" element={<Booking language={language} />} />
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/explore" element={<ExploreNow />} />

          {/* Communities Routes */}
          <Route path="/communities" element={<CommunitiesBrowse />} />
          <Route path="/communities/:slug" element={<CommunityDetail />} />

          {/* Candy Shop */}
          <Route path="/candy/shop" element={<CandyShop />} />

          {/* Services Specific Routes */}
          <Route path="/services/hotel-bookings" element={<HotelBookings />} />
          <Route path="/services/car-rentals" element={<CarRentals />} />
          <Route path="/services/airport-pickup" element={<AirportPickup />} />
          <Route path="/services/tour-guides" element={<TourGuides />} />
          <Route path="/services/tour-packages" element={<TourPackages />} />
          <Route path="/services/attraction-tickets" element={<AttractionTickets />} />
          <Route path="/services/travel-insurance" element={<TravelInsurance />} />
          <Route path="/services/private-transportation" element={<PrivateTransportation />} />
          <Route path="/services/boat-rentals" element={<BoatRentals />} />
          <Route path="/services/airbnb-listings" element={<AirbnbListings />} />
          <Route path="/services/weddings" element={<Weddings />} />
          <Route path="/services/anniversaries" element={<Anniversaries />} />
          <Route path="/services/birthdays" element={<Birthdays />} />
          <Route path="/services/bachelor-parties" element={<BachelorParties />} />
          <Route path="/services/retirement-parties" element={<RetirementParties />} />

          {/* Travel Agency Messages */}
          <Route path="/messages" element={<Messages />} />

          {/* ✅ OrgazumFans Pages */}
          <Route path="/creators" element={<CreatorsBrowse />} /> {/* public browse */}
          <Route path="/u/:id" element={<PublicProfile />} /> {/* public profile by id */}
          {/* optional username slug: <Route path="/u/@:username" element={<PublicProfile />} /> */}
          <Route path="/orgazumfans/browse" element={<CreatorsBrowse />} />
          <Route path="/orgazumfans/creator/:username" element={<CreatorProfile />} />
          <Route path="/orgazumfans/dashboard" element={<CreatorDashboard />} />
          <Route path="/orgazumfans/messages" element={<Messages />} />
          <Route path="/orgazumfans/upload" element={<ContentUpload />} />
        </Route>

        {/* Authentication */}
        <Route path="/auth" element={<Auth language={language} />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin Dashboard */}
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Admin language={language} />} />
        </Route>

        {/* 404 Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;