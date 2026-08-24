import { Route, Routes } from "react-router-dom";

import Home from "./pages/Home";
import DispatchPage from "./pages/Dispatch";
import Preview from "./pages/Preview";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dispatch" element={<DispatchPage />} />
      {/* Renders the calibration fixture with no backend at all, so the design
          can be seen before anything is deployed. */}
      <Route path="/preview" element={<Preview />} />
    </Routes>
  );
}
