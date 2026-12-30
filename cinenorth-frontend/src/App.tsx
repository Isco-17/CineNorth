import { lazy, Suspense } from 'react'
import { HelmetProvider } from 'react-helmet-async'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from './components/layout/PublicLayout'
import { AdminLayout } from './components/layout/AdminLayout'
import { ActorLayout } from './components/layout/ActorLayout'
import { ToastProvider } from './components/ui/Toast'
import { AuthProvider } from './features/auth/AuthProvider'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import { Skeleton } from './components/ui/Card'

const HomePage = lazy(() =>
  import('./pages/public/HomePage').then((m) => ({ default: m.HomePage })),
)
const FilmsPage = lazy(() =>
  import('./pages/public/FilmsPage').then((m) => ({ default: m.FilmsPage })),
)
const FilmDetailPage = lazy(() =>
  import('./pages/public/FilmDetailPage').then((m) => ({ default: m.FilmDetailPage })),
)
const ServicesPage = lazy(() =>
  import('./pages/public/ServicesPage').then((m) => ({ default: m.ServicesPage })),
)
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })),
)
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
const PrivacyPage = lazy(() =>
  import('./pages/public/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
)
const TermsPage = lazy(() =>
  import('./pages/public/TermsPage').then((m) => ({ default: m.TermsPage })),
)
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const DashboardPage = lazy(() =>
  import('./pages/admin/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const FilmsAdminPage = lazy(() =>
  import('./pages/admin/FilmsAdminPage').then((m) => ({ default: m.FilmsAdminPage })),
)
const ServicesAdminPage = lazy(() =>
  import('./pages/admin/ServicesAdminPage').then((m) => ({ default: m.ServicesAdminPage })),
)
const TestimonialsAdminPage = lazy(() =>
  import('./pages/admin/TestimonialsAdminPage').then((m) => ({ default: m.TestimonialsAdminPage })),
)
const InquiriesAdminPage = lazy(() =>
  import('./pages/admin/InquiriesAdminPage').then((m) => ({ default: m.InquiriesAdminPage })),
)
const SettingsAdminPage = lazy(() =>
  import('./pages/admin/SettingsAdminPage').then((m) => ({ default: m.SettingsAdminPage })),
)
const UsersAdminPage = lazy(() =>
  import('./pages/admin/UsersAdminPage').then((m) => ({ default: m.UsersAdminPage })),
)
const ActorDashboardPage = lazy(() =>
  import('./pages/actor/ActorDashboardPage').then((m) => ({ default: m.ActorDashboardPage })),
)
const ActorUploadPage = lazy(() =>
  import('./pages/actor/ActorUploadPage').then((m) => ({ default: m.ActorUploadPage })),
)
const ActorProfilePage = lazy(() =>
  import('./pages/actor/ActorProfilePage').then((m) => ({ default: m.ActorProfilePage })),
)
const ActorPressKitPage = lazy(() =>
  import('./pages/actor/ActorPressKitPage').then((m) => ({ default: m.ActorPressKitPage })),
)
const ShowreelPage = lazy(() =>
  import('./pages/public/ShowreelPage').then((m) => ({ default: m.ShowreelPage })),
)
const ActorPublicProfilePage = lazy(() =>
  import('./pages/public/ActorPublicProfilePage').then((m) => ({ default: m.ActorPublicProfilePage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
})

function PageLoader() {
  return (
    <div className="container-page space-y-4 py-16" aria-label="Loading page">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

export default function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ToastProvider>
            <AuthProvider>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public */}
                  <Route element={<PublicLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="films" element={<FilmsPage />} />
                    <Route path="films/:slug" element={<FilmDetailPage />} />
                    <Route path="services" element={<ServicesPage />} />
                    <Route path="showreel" element={<ShowreelPage />} />
                    <Route path="actors/:id" element={<ActorPublicProfilePage />} />
                    <Route path="about" element={<AboutPage />} />
                    <Route path="contact" element={<ContactPage />} />
                    <Route path="privacy" element={<PrivacyPage />} />
                    <Route path="terms" element={<TermsPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Auth */}
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage />} />
                  {/* Legacy redirect */}
                  <Route path="admin/login" element={<Navigate to="/login" replace />} />

                  {/* Admin — role: admin only */}
                  <Route path="admin" element={<ProtectedRoute role="admin" />}>
                    <Route element={<AdminLayout />}>
                      <Route index element={<DashboardPage />} />
                      <Route path="films" element={<FilmsAdminPage />} />
                      <Route path="services" element={<ServicesAdminPage />} />
                      <Route path="testimonials" element={<TestimonialsAdminPage />} />
                      <Route path="inquiries" element={<InquiriesAdminPage />} />
                      <Route path="settings" element={<SettingsAdminPage />} />
                      <Route path="users" element={<UsersAdminPage />} />
                      <Route path="*" element={<Navigate to="/admin" replace />} />
                    </Route>
                  </Route>

                  {/* Actor — role: actor only */}
                  <Route path="actor" element={<ProtectedRoute role="actor" />}>
                    <Route element={<ActorLayout />}>
                      <Route index element={<ActorDashboardPage />} />
                      <Route path="upload" element={<ActorUploadPage />} />
                      <Route path="profile" element={<ActorProfilePage />} />
                      <Route path="presskit" element={<ActorPressKitPage />} />
                      <Route path="*" element={<Navigate to="/actor" replace />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  )
}
