import { Link, useLocation } from "react-router";
import { useState, useEffect } from "react";

export function Navigation({ isOverlay = false }: { isOverlay?: boolean }) {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const navItems = [
    { path: "/", label: "Home", description: "Overview" },
    { path: "/funding", label: "Funding Rates", description: "Arbitrage signals with AI" },
    { path: "/memecoin", label: "Memecoins", description: "Trending tokens & new listings" },
    { path: "/yield", label: "Yield Opportunities", description: "DeFi yield curves" },
  ];

  // Check if mobile on mount and resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <>
      <nav
        style={{
          position: isOverlay ? "fixed" : "relative",
          top: isOverlay ? 0 : "auto",
          left: 0,
          right: 0,
          zIndex: isMobileMenuOpen ? 10000 : (isOverlay ? 20 : "auto"),
          backgroundColor: isOverlay ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.8)",
          backdropFilter: isOverlay ? "blur(10px)" : "blur(10px)",
          borderBottom: isOverlay ? "none" : "1px solid rgba(53, 193, 159, 0.2)",
          padding: isMobile ? "1rem" : "1rem 2rem",
          marginBottom: isOverlay ? 0 : "2rem",
        }}
      >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2rem" }}>
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              fontSize: isMobile ? "1.25rem" : "1.5rem",
              fontWeight: "bold",
              color: "#35c19f",
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            <img
              src="/logo.jpg"
              alt="Lucid Signal Logo"
              style={{
                width: isMobile ? "32px" : "40px",
                height: isMobile ? "32px" : "40px",
                borderRadius: "50%",
                objectFit: "cover",
                display: "block",
                flexShrink: 0,
                border: "2px solid rgba(53, 193, 159, 0.3)",
              }}
              onError={(e) => {
                console.error("Failed to load logo image");
                e.currentTarget.style.display = "none";
              }}
            />
            {!isMobile && "Lucid Signal"}
          </Link>

          {/* Desktop Navigation */}
          {!isMobile && (
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    style={{
                      padding: "0.5rem 1rem",
                      borderRadius: "0.25rem",
                      textDecoration: "none",
                      color: isOverlay 
                        ? (isActive ? "#fff" : "rgba(255, 255, 255, 0.8)")
                        : (isActive ? "#35c19f" : "rgba(255, 255, 255, 0.7)"),
                      backgroundColor: "transparent",
                      fontWeight: isActive ? "600" : "400",
                      transition: "all 0.2s",
                      backdropFilter: isOverlay ? "blur(5px)" : "none",
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Mobile Hamburger Button */}
          {isMobile && (
            <button
              onClick={toggleMobileMenu}
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-around",
                width: "30px",
                height: "30px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: 0,
                zIndex: 1001,
              }}
              aria-label="Toggle menu"
            >
              <span
                style={{
                  width: "100%",
                  height: "3px",
                  backgroundColor: isMobileMenuOpen ? "#35c19f" : "#fff",
                  borderRadius: "2px",
                  transition: "all 0.3s ease",
                  transform: isMobileMenuOpen ? "rotate(45deg) translate(8px, 8px)" : "none",
                }}
              />
              <span
                style={{
                  width: "100%",
                  height: "3px",
                  backgroundColor: "#fff",
                  borderRadius: "2px",
                  transition: "all 0.3s ease",
                  opacity: isMobileMenuOpen ? 0 : 1,
                }}
              />
              <span
                style={{
                  width: "100%",
                  height: "3px",
                  backgroundColor: isMobileMenuOpen ? "#35c19f" : "#fff",
                  borderRadius: "2px",
                  transition: "all 0.3s ease",
                  transform: isMobileMenuOpen ? "rotate(-45deg) translate(7px, -7px)" : "none",
                }}
              />
            </button>
          )}
        </div>

      </div>
    </nav>
    
    {/* Mobile Menu Overlay - rendered outside nav for proper z-index */}
    {isMobile && isMobileMenuOpen && (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.98)",
          backdropFilter: "blur(20px)",
          zIndex: 9998,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
        }}
        onClick={(e) => {
          // Close menu when clicking on overlay background
          if (e.target === e.currentTarget) {
            setIsMobileMenuOpen(false);
          }
        }}
      >
        {/* Mobile Menu Content */}
        <div
          style={{
            position: "relative",
            width: "100%",
            minHeight: "100vh",
            paddingTop: "80px", // Space for nav bar
            paddingBottom: "2rem",
          }}
        >
          <div
            style={{
              maxWidth: "600px",
              margin: "0 auto",
              padding: "0 1rem",
            }}
          >
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  style={{
                    display: "block",
                    padding: "1.25rem",
                    marginBottom: "0.75rem",
                    borderRadius: "0.75rem",
                    textDecoration: "none",
                    color: isActive ? "#35c19f" : "#fff",
                    backgroundColor: isActive 
                      ? "rgba(53, 193, 159, 0.15)" 
                      : "rgba(255, 255, 255, 0.05)",
                    fontWeight: isActive ? "600" : "500",
                    transition: "all 0.2s ease",
                    border: isActive 
                      ? "1px solid rgba(53, 193, 159, 0.4)" 
                      : "1px solid rgba(255, 255, 255, 0.1)",
                    boxShadow: isActive 
                      ? "0 4px 12px rgba(53, 193, 159, 0.2)" 
                      : "0 2px 8px rgba(0, 0, 0, 0.3)",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
                      e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.3)";
                      e.currentTarget.style.transform = "translateX(4px)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.05)";
                      e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
                      e.currentTarget.style.transform = "translateX(0)";
                    }
                  }}
                >
                  <div 
                    style={{ 
                      fontSize: "1.125rem", 
                      fontWeight: "600",
                      marginBottom: "0.25rem",
                      color: isActive ? "#35c19f" : "#fff",
                    }}
                  >
                    {item.label}
                  </div>
                  <div 
                    style={{ 
                      fontSize: "0.875rem", 
                      color: isActive ? "rgba(53, 193, 159, 0.8)" : "rgba(255, 255, 255, 0.7)",
                      lineHeight: "1.4",
                    }}
                  >
                    {item.description}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    )}
    </>
  );
}




