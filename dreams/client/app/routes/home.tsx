import type { Route } from "./+types/home";
import { Link } from "react-router";
import { Hero3D } from "../components/Hero3D";
import { useState, useEffect } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Lucid Signal - Alpha Trading Signal Agent" },
    { name: "description", content: "Alpha Trading Signal Agent on Lucid - Funding rate arbitrage, whale alerts, memecoin alerts, and yield opportunities" },
  ];
}

export default function Home() {
  const [showFeatures, setShowFeatures] = useState(false);
  const [displayedText, setDisplayedText] = useState("");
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

  const services = [
    {
      path: "/funding",
      title: "Funding Rate Arbitrage",
      description: "Get funding rate arbitrage signals based on technical analysis and funding rates across multiple exchanges (Hyperliquid, Extended, Paradex, Binance Futures) with AI-powered trading recommendations.",
      icon: "📊",
    },
    {
      path: "/whale",
      title: "Whale Alerts",
      description: "Monitor large transactions ($100k+ USD) on Solana and Starknet networks. Track whale movements and identify significant market activity.",
      icon: "🐋",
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
          padding: "2rem",
          zIndex: 15,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          {/* Logo on the left */}
          <img
            src="/logo.jpg"
            alt="Lucid Signal Logo"
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              objectFit: "cover",
              display: "block",
              border: "2px solid rgba(53, 193, 159, 0.3)",
            }}
            onError={(e) => {
              console.error("Failed to load logo image");
              e.currentTarget.style.display = "none";
            }}
          />
          
          {/* Social links on the right */}
          <div style={{
            display: "flex",
            gap: "1.5rem",
            alignItems: "center",
          }}>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#fff",
                textDecoration: "none",
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: "1rem",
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
              X/Twitter
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#fff",
                textDecoration: "none",
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: "1rem",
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
          padding: "2rem",
          paddingTop: "40%",
          paddingBottom: "20%",
        }}>
          {/* Logo with typing animation */}
          <h1 style={{ 
            fontSize: "4rem", 
            marginBottom: "0.5rem",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            display: "inline-block",
            position: "relative",
            minHeight: "5.5rem",
            paddingBottom: "5%",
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
            fontSize: "1.5rem", 
            color: "#35c19f",
            marginBottom: "2rem",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            Alpha Trading Signal Agent on Lucid
          </p>
          
          {/* Animated Button - positioned closer to bottom */}
          <button
            onClick={() => setShowFeatures(!showFeatures)}
            style={{
              padding: "1rem 3rem",
              fontSize: "1.25rem",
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
            marginTop: "2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: "0.9rem",
            fontStyle: "italic",
            color: "rgba(255, 255, 255, 0.7)",
          }}>
            <span>Built on</span>
            <img
              src="/daydreams.png"
              alt="Daydreams Logo"
              style={{
                width: "20px",
                height: "20px",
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
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "2rem",
                maxWidth: "900px",
                width: "90%",
                zIndex: 21,
                animation: "popIn 0.5s ease",
              }}
            >
              {services.map((service, index) => (
                <Link
                  key={service.path}
                  to={service.path}
                  onClick={() => setShowFeatures(false)}
                  style={{
                    padding: "3rem 2rem",
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    backdropFilter: "blur(20px)",
                    borderRadius: "1rem",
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
                    e.currentTarget.style.transform = "scale(1.05)";
                    e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.8)";
                    e.currentTarget.style.boxShadow = "0 0 40px rgba(53, 193, 159, 0.4)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.3)";
                    e.currentTarget.style.boxShadow = "0 0 30px rgba(53, 193, 159, 0.2)";
                  }}
                >
                  <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>{service.icon}</div>
                  <h2 style={{ fontSize: "1.75rem", marginBottom: "0.5rem", color: "#35c19f" }}>
                    {service.title}
                  </h2>
                  <p style={{ fontSize: "0.9rem", color: "rgba(255, 255, 255, 0.8)", lineHeight: "1.5" }}>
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
