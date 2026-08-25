import { Route, Routes } from "react-router-dom";

import Home from "./pages/Home";
import DispatchPage from "./pages/Dispatch";
import Preview from "./pages/Preview";
import Antechamber from "./pages/Antechamber";
import AntechamberPreview from "./pages/AntechamberPreview";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dispatch" element={<DispatchPage />} />
      {/* Renders the calibration fixture with no backend at all, so the design
          can be seen before anything is deployed. */}
      <Route path="/preview" element={<Preview />} />
      <Route path="/antechamber" element={<Antechamber />} />
      <Route path="/antechamber/preview" element={<AntechamberPreview />} />
    </Routes>
  );
}
