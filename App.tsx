import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import NewAnalysis from './components/NewAnalysis';
import ListAnalysis from './components/ListAnalysis';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import { User, AnalysisData } from './types';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

// --- MAIN APP COMPONENT ---

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('smartconsult_current_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [currentPage, setCurrentPage] = useState(() => {
    const saved = localStorage.getItem('smartconsult_current_user');
    return saved ? 'dashboard' : 'login';
  });
  const [analyses, setAnalyses] = useState<AnalysisData[]>([]);
  const [editingAnalysis, setEditingAnalysis] = useState<AnalysisData | null>(null);
  const [newAnalysisKey, setNewAnalysisKey] = useState(() => Date.now().toString());
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // Sincronização de sessão baseada localmente (Sem autenticação Firebase)
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('smartconsult_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('smartconsult_current_user');
    }
  }, [currentUser]);

  // Sync Analyses with Firestore in Real-Time
  useEffect(() => {
    if (!currentUser) {
      setAnalyses([]);
      return;
    }

    let q;
    const analysesRef = collection(db, 'analyses');
    if (currentUser.role === 'ADMIN') {
      q = query(analysesRef);
    } else {
      q = query(analysesRef, where('consultantId', '==', currentUser.id));
    }

    const unsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const items: AnalysisData[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as AnalysisData);
        });
        // Sort: newest first
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setAnalyses(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'analyses');
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const handleLogin = (user: any) => {
      setCurrentUser(user);
      localStorage.setItem('smartconsult_current_user', JSON.stringify(user));
      setCurrentPage('dashboard');
      localStorage.removeItem('smartconsult_autosave');
      setNewAnalysisKey(Date.now().toString());
  };

  const handleSaveAnalysis = async (updatedData: AnalysisData) => {
      try {
          await setDoc(doc(db, 'analyses', updatedData.id), updatedData);
      } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `analyses/${updatedData.id}`);
      }
  };


  const handleOpenAnalysis = (analysis: AnalysisData) => {
      setEditingAnalysis(analysis);
      setCurrentPage('new-analysis');
  };

  // --- LOGIN VIEW ---
  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout 
        user={currentUser} 
        onLogout={() => {
            setCurrentUser(null);
            setCurrentPage('login');
            setEditingAnalysis(null);
            localStorage.removeItem('smartconsult_current_user');
            localStorage.removeItem('smartconsult_autosave');
        }} 
        currentPage={currentPage} 
        onNavigate={(page) => {
            setCurrentPage(page);
            if (page === 'new-analysis') {
                setEditingAnalysis(null); // Reset when clicking sidebar "New"
                setNewAnalysisKey(Date.now().toString()); // Force a completely fresh instance
                localStorage.removeItem('smartconsult_autosave'); // Ensure no stale data is restored
            }
            // Always remove the autosave when leaving 'new-analysis' screen to ensure a clean slate
            if (page !== 'new-analysis') {
                localStorage.removeItem('smartconsult_autosave');
            }
        }}
        toggleTheme={toggleTheme}
        isDarkMode={isDarkMode}
    >
      {currentPage === 'dashboard' && <Dashboard currentUser={currentUser} analyses={analyses} />}
      
      {currentPage === 'new-analysis' && (
          <NewAnalysis 
            key={editingAnalysis ? editingAnalysis.id : newAnalysisKey}
            currentUser={currentUser} 
            initialData={editingAnalysis}
            onSaveDraft={handleSaveAnalysis}
            onFinalize={handleSaveAnalysis}
            onCancel={() => {
                localStorage.removeItem('smartconsult_autosave');
                setCurrentPage('list-analysis');
            }}
          />
      )}
      
      {currentPage === 'list-analysis' && (
        <ListAnalysis 
            currentUser={currentUser} 
            analyses={analyses} 
            onOpenAnalysis={handleOpenAnalysis} 
        />
      )}
      
      {currentPage === 'user-management' && currentUser.role === 'ADMIN' && (
        <UserManagement currentUser={currentUser} />
      )}
    </Layout>
  );
};

export default App;
