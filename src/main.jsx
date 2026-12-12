import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AppProvider } from "./lib";
import { CartProvider } from "./cart/CartContext";
import App from "./App";
import "./styles.css";
import "./motion/quiet-reveal.css";
import "./theme/reference.css";
import "./theme/product-gallery.css";
import "./theme/product-information.css";
import "./theme/cart.css";
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AppProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </AppProvider>
  </BrowserRouter>,
);
