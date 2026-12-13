import { QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { AuthProvider } from "./auth/AuthProvider";
import { RequireAdmin } from "./auth/RequireAdmin";
import { RequireAuth } from "./auth/RequireAuth";
import { SignedOutOnly } from "./auth/SignedOutOnly";
import { AdminEventsPage } from "./features/admin/AdminEventsPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { SignInPage } from "./features/auth/SignInPage";
import { EventPage } from "./features/events/EventPage";
import { EventsPage } from "./features/events/EventsPage";
import { NotFoundPage } from "./features/notFound/NotFoundPage";
import { MyTicketsPage } from "./features/tickets/MyTicketsPage";
import { AppShell } from "./layout/AppShell";
import { createQueryClient } from "./lib/queryClient";
import { ToastProvider } from "./toast/ToastProvider";

/** The whole app: providers and routes. Tests render it as is (see __tests__/support/render.tsx). */
export default function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route element={<SignedOutOnly />}>
                <Route path="/" element={<SignInPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
              <Route element={<RequireAuth />}>
                <Route element={<AppShell />}>
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/:eventId" element={<EventPage />} />
                  <Route path="/tickets" element={<MyTicketsPage />} />
                  <Route element={<RequireAdmin />}>
                    <Route path="/admin" element={<AdminEventsPage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}
