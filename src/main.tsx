import React from "react"
import ReactDOM from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import App from "./App"
import { queryClient } from "@/lib/queryClient"
import { ThemeProvider } from "@/providers/ThemeProvider"
import { useAuthStore } from "@/stores/authStore"
import "./index.css"

void useAuthStore.getState().bootstrapSession()

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>
)
