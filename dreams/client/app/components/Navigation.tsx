import { Link, useLocation } from "react-router";

export function Navigation({ isOverlay = false }: { isOverlay?: boolean }) {
  const location = useLocation();

  const navItems = [
    { path: "/", label: "Home", description: "Overview" },
    { path: "/funding", label: "Funding Rates", description: "Arbitrage signals with AI" },
    { path: "/whale", label: "Whale Alerts", description: "Large transactions monitoring" },
    { path: "/memecoin", label: "Memecoin Alerts", description: "Pumps, dumps & volume spikes" },
    { path: "/yield", label: "Yield Opportunities", description: "DeFi yield curves" },
  ];

  return (
    <nav
      style={{
        position: isOverlay ? "fixed" : "relative",
        top: isOverlay ? 0 : "auto",
        left: 0,
        right: 0,
        zIndex: isOverlay ? 20 : "auto",
        backgroundColor: isOverlay ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.8)",
        backdropFilter: isOverlay ? "blur(10px)" : "blur(10px)",
        borderBottom: isOverlay ? "none" : "1px solid rgba(53, 193, 159, 0.2)",
        padding: "1rem 2rem",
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
              fontSize: "1.5rem",
              fontWeight: "bold",
              color: "#35c19f",
              textDecoration: "none",
            }}
          >
            <img
              src="/logo.jpg"
              alt="Lucid Signal Logo"
              style={{
                width: "40px",
                height: "40px",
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
            Lucid Signal
          </Link>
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
        </div>
      </div>
    </nav>
  );
}


