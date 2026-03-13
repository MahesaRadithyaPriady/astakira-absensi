import { BrowserRouter, Routes, Route } from "react-router-dom";
import { createRoot } from "react-dom/client";

import "../css/app.css";

import Landing from "./pages/Landing";
import Home from "./pages/Home";
import Login from "./pages/Login";
import VerifyRequired from "./pages/VerifyRequired";
import AccountInactive from "./pages/AccountInactive";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Home />} />
        <Route path="/dashboard/:tab" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verified" element={<VerifyRequired />} />
        <Route path="/inactive" element={<AccountInactive />} />
      </Routes>
    </BrowserRouter>
  );
}

const el = document.getElementById("app");
if (el) {
  createRoot(el).render(<App />);
}
