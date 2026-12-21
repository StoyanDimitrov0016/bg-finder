import { RouterProvider } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { router } from "./router";
import "./styles/app.css";

const root = document.querySelector("#root");
if (!root) {
  throw new Error("No #root element");
}

createRoot(root).render(<RouterProvider router={router} />);
