import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Yeh file poori React app ko browser ke page mein shuru karti hai.
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
