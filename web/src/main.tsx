import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AdminPage } from "./AdminPage";
import { App } from "./App";
import "./styles.css";

// Two pages and no router package: the Worker serves index.html for every non-API path.
const isAdmin = window.location.pathname.replace(/\/+$/, "") === "/admin";

createRoot(document.getElementById("root")!).render(<StrictMode>{isAdmin ? <AdminPage /> : <App />}</StrictMode>);
