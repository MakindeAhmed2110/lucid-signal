import type { Route } from "./+types/home";
import { Link } from "react-router";
import { Hero3D } from "../components/Hero3D";
import { useState, useEffect } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Lucid Signal - Alpha Trading Signal Agent" },
    { name: "description", content: "Alpha Trading Signal Agent on Lucid - Funding rate arbitrage, memecoin alerts, and yield opportunities" },
  ];
}

export default function Home() {
  const [showFeatures, setShowFeatures] = useState(false);
  const [displayedText, setDisplayedText] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const fullText = "Lucid Signal";
  
  useEffect(() => {
    let currentIndex = 0;
    setDisplayedText(""); // Reset on mount
    const typingInterval = setInterval(() => {
      if (currentIndex < fullText.length) {
        setDisplayedText(fullText.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        clearInterval(typingInterval);
      }
    }, 100); // Adjust speed here (100ms per character)
    
    return () => clearInterval(typingInterval);
  }, [fullText]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const services = [
    {
      path: "/funding",
      title: "Funding Rate Arbitrage",
      description: "Get funding rate arbitrage signals based on technical analysis and funding rates across multiple exchanges (Hyperliquid, Extended, Paradex, Binance Futures) with AI-powered trading recommendations.",
      icon: "📊",
    },
    {
      path: "/memecoin",
      title: "Memecoin Alerts",
      description: "Get real-time memecoin alerts for Solana and Ethereum networks. Detects pumps, dumps, volume spikes, and new listings.",
      icon: "🚀",
    },
    {
      path: "/yield",
      title: "Yield Opportunities",
      description: "Get DeFi yield curve opportunities from Aave, Curve, and Pendle. Organized by asset with best APY and risk levels.",
      icon: "💰",
    },
  ];

  return (
    <div style={{ position: "relative" }}>
      {/* Hero Section with 3D Background */}
      <div style={{ position: "relative", width: "100%", height: "100vh", overflow: "hidden" }}>
        <Hero3D />
        
        {/* Header in Hero Section */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          padding: isMobile ? "1rem" : "2rem",
          zIndex: 15,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: isMobile ? "0.5rem" : "0",
        }}>
          {/* Logo on the left */}
          <img
            src="/logo.jpg"
            alt="Lucid Signal Logo"
            style={{
              width: isMobile ? "40px" : "60px",
              height: isMobile ? "40px" : "60px",
              borderRadius: "50%",
              objectFit: "cover",
              display: "block",
              border: "2px solid rgba(53, 193, 159, 0.3)",
              flexShrink: 0,
            }}
            onError={(e) => {
              console.error("Failed to load logo image");
              e.currentTarget.style.display = "none";
            }}
          />
          
          {/* Social links on the right */}
          <div style={{
            display: "flex",
            gap: isMobile ? "0.75rem" : "1.5rem",
            alignItems: "center",
            flexWrap: "wrap",
          }}>
            <a
              href="https://x.com/use_lucid"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#fff",
                textDecoration: "none",
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: isMobile ? "0.85rem" : "1rem",
                fontStyle: "italic",
                transition: "all 0.3s ease",
                animation: "pulse 2s ease-in-out infinite",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#35c19f";
                e.currentTarget.style.textShadow = "0 0 10px rgba(53, 193, 159, 0.5)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "#fff";
                e.currentTarget.style.textShadow = "none";
              }}
            >
              {isMobile ? "X" : "X/Twitter"}
            </a>
            <a
              href="https://github.com/MakindeAhmed2110/lucid-signal"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#fff",
                textDecoration: "none",
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: isMobile ? "0.85rem" : "1rem",
                fontStyle: "italic",
                transition: "all 0.3s ease",
                animation: "pulse 2s ease-in-out infinite",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#35c19f";
                e.currentTarget.style.textShadow = "0 0 10px rgba(53, 193, 159, 0.5)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "#fff";
                e.currentTarget.style.textShadow = "none";
              }}
            >
              Github
            </a>
          </div>
        </div>

        {/* Overlay Content */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          zIndex: 10,
          background: "linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7))",
          padding: isMobile ? "1rem" : "2rem",
          paddingTop: isMobile ? "30%" : "40%",
          paddingBottom: isMobile ? "10%" : "20%",
        }}>
          {/* Logo with typing animation */}
          <h1 style={{ 
            fontSize: isMobile ? "2.5rem" : "4rem", 
            marginBottom: "0.5rem",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            display: "inline-block",
            position: "relative",
            minHeight: isMobile ? "3rem" : "5.5rem",
            paddingBottom: isMobile ? "2%" : "5%",
            textAlign: "center",
          }}>
            <span style={{
              display: "inline-block",
              borderRight: "3px solid #35c19f",
              paddingRight: "0.5rem",
              animation: displayedText.length === fullText.length ? "blink 1s infinite" : "none",
            }}>
              {displayedText || "\u00A0"}
            </span>
          </h1>
          
          {/* One-line description */}
          <p style={{ 
            fontSize: isMobile ? "1rem" : "1.5rem", 
            color: "#35c19f",
            marginBottom: isMobile ? "1.5rem" : "2rem",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
            padding: isMobile ? "0 1rem" : "0",
          }}>
            Alpha Trading Signal Agent on Lucid
          </p>
          
          {/* Animated Button - positioned closer to bottom */}
          <button
            onClick={() => setShowFeatures(!showFeatures)}
            style={{
              padding: isMobile ? "0.75rem 2rem" : "1rem 3rem",
              fontSize: isMobile ? "1rem" : "1.25rem",
              fontWeight: "bold",
              color: "#fff",
              backgroundColor: showFeatures ? "rgba(53, 193, 159, 0.8)" : "rgba(53, 193, 159, 0.6)",
              border: "2px solid #35c19f",
              borderRadius: "0.5rem",
              cursor: "pointer",
              textShadow: "0 0 10px rgba(53, 193, 159, 0.5)",
              boxShadow: "0 0 20px rgba(53, 193, 159, 0.3)",
              transition: "all 0.3s ease",
              transform: showFeatures ? "scale(0.95)" : "scale(1)",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              width: isMobile ? "auto" : "auto",
              maxWidth: isMobile ? "90%" : "none",
            }}
            onMouseEnter={(e) => {
              if (!showFeatures) {
                e.currentTarget.style.transform = "scale(1.1)";
                e.currentTarget.style.boxShadow = "0 0 30px rgba(53, 193, 159, 0.5)";
              }
            }}
            onMouseLeave={(e) => {
              if (!showFeatures) {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 0 20px rgba(53, 193, 159, 0.3)";
              }
            }}
          >
            {showFeatures ? "Close" : "Explore Features"}
          </button>

          {/* Built on Daydreams */}
          <div style={{
            marginTop: isMobile ? "1.5rem" : "2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: isMobile ? "0.75rem" : "0.9rem",
            fontStyle: "italic",
            color: "rgba(255, 255, 255, 0.7)",
            flexWrap: "wrap",
          }}>
            <span>Built on</span>
            <img
              src="/daydreams.png"
              alt="Daydreams Logo"
              style={{
                width: isMobile ? "16px" : "20px",
                height: isMobile ? "16px" : "20px",
                objectFit: "contain",
              }}
              onError={(e) => {
                console.error("Failed to load daydreams logo");
                e.currentTarget.style.display = "none";
              }}
            />
            <span>Daydreams</span>
          </div>
        </div>

        {/* Feature Buttons Overlay - appears when button is clicked */}
        {showFeatures && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 20,
              animation: "fadeIn 0.3s ease",
            }}
          >
            {/* Blurry background */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                backgroundColor: "rgba(0, 0, 0, 0.7)",
                backdropFilter: "blur(10px)",
              }}
              onClick={() => setShowFeatures(false)}
            />
            
            {/* Feature Buttons Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
                gap: isMobile ? "0.75rem" : "2rem",
                maxWidth: isMobile ? "85%" : "900px",
                width: isMobile ? "85%" : "90%",
                zIndex: 21,
                animation: "popIn 0.5s ease",
                padding: isMobile ? "0.5rem" : "0",
              }}
            >
              {services.map((service, index) => (
                <Link
                  key={service.path}
                  to={service.path}
                  onClick={() => setShowFeatures(false)}
                  style={{
                    padding: isMobile ? "1.25rem 1rem" : "3rem 2rem",
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    backdropFilter: "blur(20px)",
                    borderRadius: isMobile ? "0.75rem" : "1rem",
                    border: "2px solid rgba(53, 193, 159, 0.3)",
                    textDecoration: "none",
                    color: "#fff",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    transition: "all 0.3s ease",
                    transform: `scale(0)`,
                    animation: `popInButton 0.5s ease ${index * 0.1}s forwards`,
                    boxShadow: "0 0 30px rgba(53, 193, 159, 0.2)",
                    fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                  }}
                  onMouseEnter={(e) => {
                    if (!isMobile) {
                      e.currentTarget.style.transform = "scale(1.05)";
                      e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.8)";
                      e.currentTarget.style.boxShadow = "0 0 40px rgba(53, 193, 159, 0.4)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isMobile) {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.3)";
                      e.currentTarget.style.boxShadow = "0 0 30px rgba(53, 193, 159, 0.2)";
                    }
                  }}
                >
                  <div style={{ fontSize: isMobile ? "2rem" : "4rem", marginBottom: isMobile ? "0.5rem" : "1rem" }}>{service.icon}</div>
                  <h2 style={{ fontSize: isMobile ? "1rem" : "1.75rem", marginBottom: isMobile ? "0.25rem" : "0.5rem", color: "#35c19f" }}>
                    {service.title}
                  </h2>
                  <p style={{ fontSize: isMobile ? "0.75rem" : "0.9rem", color: "rgba(255, 255, 255, 0.8)", lineHeight: isMobile ? "1.4" : "1.5" }}>
                    {service.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
