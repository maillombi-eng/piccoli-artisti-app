import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

import AppLayout from './components/layout/AppLayout';
import BookList from './pages/BookList';
import BookDetail from './pages/BookDetail';
import KDPGuide from './pages/KDPGuide';
import AutoBook from './pages/AutoBook';
import NicheAnalysis from './pages/NicheAnalysis';
import SmartBook from './pages/SmartBook';
import KDPExport from './pages/KDPExport';
import KDPProcessor from './pages/KDPProcessor';
import Dashboard from './pages/Dashboard';
import DidatticaBook from './pages/DidatticaBook';
import PrerequisitiBook from './pages/PrerequisitiBook';
import NarrativoDidattico from './pages/NarrativoDidattico';
import PercorsoPrerequisiti from './pages/PercorsoPrerequisiti.jsx';
import PercorsiSalvati from './pages/PercorsiSalvati.jsx';


const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-sm text-muted-foreground font-heading">Caricamento KipScout...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<BookList />} />
        <Route path="/libri" element={<BookList />} />
        <Route path="/libri/:id" element={<BookDetail />} />
        <Route path="/guida-kdp" element={<KDPGuide />} />
        <Route path="/auto" element={<AutoBook />} />
        <Route path="/nicchie" element={<NicheAnalysis />} />
        <Route path="/smart" element={<SmartBook />} />
        <Route path="/kdp-export" element={<KDPExport />} />
        <Route path="/kdp-processor" element={<KDPProcessor />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/didattica" element={<DidatticaBook />} />
        <Route path="/prerequisiti" element={<PrerequisitiBook />} />
        <Route path="/narrativo" element={<NarrativoDidattico />} />
        <Route path="/percorso" element={<PercorsoPrerequisiti />} />
        <Route path="/percorsi-salvati" element={<PercorsiSalvati />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App