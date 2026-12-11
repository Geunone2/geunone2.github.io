import { lazy } from "react";
import { Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import PortfolioIndex from "./pages/PortfolioIndex";

// 마크다운 라이브러리는 글 페이지에 처음 들어갈 때만 내려받는다.
const PortfolioPage = lazy(() => import("./pages/PortfolioPage"));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="portfolio" element={<PortfolioIndex />} />
        <Route path="portfolio/*" element={<PortfolioPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
