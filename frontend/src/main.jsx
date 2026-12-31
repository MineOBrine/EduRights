import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ModulesProvider } from "./context/ModulesContext.jsx";
import { GameProvider } from "./context/GameContext.jsx";
import "./styles/global.css";
import "./styles/language.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <ModulesProvider>
            <GameProvider>
              <App />
            </GameProvider>
          </ModulesProvider>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);