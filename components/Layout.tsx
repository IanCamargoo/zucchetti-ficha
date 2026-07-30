import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
  toggleTheme: () => void;
  isDarkMode: boolean;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, currentPage, onNavigate, children, toggleTheme, isDarkMode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (!user) return <>{children}</>;

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  const handleNavigate = (page: string) => {
    onNavigate(page);
    closeSidebar();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg flex flex-col md:flex-row font-sans transition-colors duration-300">
      
      {/* Mobile Header */}
      <header className="md:hidden bg-zucchetti-blue dark:bg-slate-900 text-white p-4 flex justify-between items-center fixed top-0 w-full z-20 shadow-md transition-colors">
         <div className="flex items-center gap-2">
            <img src="https://www.zucchetti.com.br/wp-content/uploads/2021/08/Logo-Zucchetti-Horizontal-Azul.png" alt="Zucchetti" className="h-6 brightness-0 invert" />
         </div>
         <button onClick={toggleSidebar} className="text-white focus:outline-none p-2">
           <i className={`fas ${isSidebarOpen ? 'fa-times' : 'fa-bars'} text-2xl`}></i>
         </button>
      </header>

      {/* Overlay for mobile when sidebar is open */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden"
          onClick={closeSidebar}
        ></div>
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:fixed top-0 left-0 h-full w-64 bg-zucchetti-blue dark:bg-slate-900 text-white flex flex-col shadow-2xl z-40
        transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
        border-r border-transparent dark:border-slate-700
      `}>
        <div className="p-6 border-b border-blue-800 dark:border-slate-800 flex items-center justify-center bg-white dark:bg-slate-950 hidden md:flex transition-colors">
           <img src="https://www.zucchetti.com.br/wp-content/uploads/2021/08/Logo-Zucchetti-Horizontal-Azul.png" alt="Zucchetti" className="h-8 dark:brightness-0 dark:invert" />
        </div>

        {/* Mobile-only logo inside sidebar */}
        <div className="p-6 border-b border-blue-800 dark:border-slate-800 flex items-center justify-between md:hidden">
             <span className="font-bold text-lg">Menu</span>
             <button onClick={closeSidebar}><i className="fas fa-times"></i></button>
        </div>
        
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full border-2 border-zucchetti-yellow" />
            <div>
              <p className="text-sm font-semibold text-gray-100">{user.name}</p>
              <p className="text-xs text-blue-200 dark:text-gray-400">{user.role === UserRole.ADMIN ? 'Master Admin' : 'Consultor'}</p>
            </div>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => handleNavigate('dashboard')}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 ${
                currentPage === 'dashboard' 
                ? 'bg-zucchetti-yellow text-zucchetti-blue font-bold shadow-lg transform scale-105' 
                : 'hover:bg-blue-800 dark:hover:bg-slate-800 text-white/90 hover:text-white'
              }`}
            >
              <i className="fas fa-chart-line w-5"></i>
              Dashboard
            </button>
            
            <button
              onClick={() => handleNavigate('new-analysis')}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 ${
                currentPage === 'new-analysis' 
                ? 'bg-zucchetti-yellow text-zucchetti-blue font-bold shadow-lg transform scale-105' 
                : 'hover:bg-blue-800 dark:hover:bg-slate-800 text-white/90 hover:text-white'
              }`}
            >
              <i className="fas fa-plus-circle w-5"></i>
              Nova Ficha
            </button>

            <button
              onClick={() => handleNavigate('list-analysis')}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 ${
                currentPage === 'list-analysis' 
                ? 'bg-zucchetti-yellow text-zucchetti-blue font-bold shadow-lg transform scale-105' 
                : 'hover:bg-blue-800 dark:hover:bg-slate-800 text-white/90 hover:text-white'
              }`}
            >
              <i className="fas fa-list w-5"></i>
              Minhas Fichas
            </button>

            {user.role === UserRole.ADMIN && (
              <button
                onClick={() => handleNavigate('user-management')}
                className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 ${
                  currentPage === 'user-management' 
                  ? 'bg-zucchetti-yellow text-zucchetti-blue font-bold shadow-lg transform scale-105' 
                  : 'hover:bg-blue-800 dark:hover:bg-slate-800 text-white/90 hover:text-white'
                }`}
              >
                <i className="fas fa-users w-5"></i>
                Gestão de Usuários
              </button>
            )}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-blue-800 dark:border-slate-800 space-y-4">
          
          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme}
            className="w-full py-2 px-4 rounded-lg bg-blue-900/50 dark:bg-slate-800/50 text-blue-100 hover:text-white flex items-center justify-between transition-colors border border-blue-800 dark:border-slate-700"
          >
            <span className="text-sm font-medium">Tema: {isDarkMode ? 'Escuro' : 'Claro'}</span>
            <i className={`fas ${isDarkMode ? 'fa-moon text-zucchetti-yellow' : 'fa-sun text-orange-300'}`}></i>
          </button>

          <button onClick={onLogout} className="w-full text-blue-200 hover:text-white flex items-center gap-2 transition-colors text-sm">
            <i className="fas fa-sign-out-alt"></i> Sair do Sistema
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 pt-20 md:pt-8 transition-all w-full min-h-screen">
        {children}
      </main>
    </div>
  );
};

export default Layout;