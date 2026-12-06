import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Dashboard } from './pages/Dashboard';
import { Feed } from './pages/Feed';
import { Login } from './pages/Login';
import { PostDetail } from './pages/PostDetail';
import { PostEditor } from './pages/PostEditor';
import { Profile } from './pages/Profile';
import { ProfileSettings } from './pages/ProfileSettings';
import { Register } from './pages/Register';
import { TagPage } from './pages/TagPage';
import { TagsDirectory } from './pages/TagsDirectory';

function NotFoundView() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The route you visited does not exist or has moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Return to feed
      </Link>
    </main>
  );
}

function HandleRoute() {
  const { handle } = useParams<{ handle: string }>();
  if (handle && handle.startsWith('@') && handle.length > 1) {
    return <Profile usernameOverride={handle.slice(1)} />;
  }
  return <NotFoundView />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-white text-slate-900 transition-colors dark:bg-[#0B1120] dark:text-slate-100">
            <Navbar />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<Feed />} />
                <Route path="/post/:slug" element={<PostDetail />} />
                <Route path="/tags" element={<TagsDirectory />} />
                <Route path="/tag/:slug" element={<TagPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile/:identifier" element={<Profile />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/editor/new"
                  element={
                    <ProtectedRoute>
                      <PostEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/editor/:id"
                  element={
                    <ProtectedRoute>
                      <PostEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <ProfileSettings />
                    </ProtectedRoute>
                  }
                />

                <Route path="/:handle" element={<HandleRoute />} />
                <Route path="*" element={<NotFoundView />} />
              </Routes>
            </div>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
