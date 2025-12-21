import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("/funding", "routes/funding.tsx"),
  route("/whale", "routes/whale.tsx"),
  route("/memecoin", "routes/memecoin.tsx"),
  route("/yield", "routes/yield.tsx"),
] satisfies RouteConfig;
