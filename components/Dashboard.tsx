import React from 'react';
import { User, UserRole, AnalysisData } from '../types';

interface DashboardProps {
    currentUser: User;
    analyses: AnalysisData[];
}

const Dashboard: React.FC<DashboardProps> = ({ currentUser, analyses }) => {
    const visibleAnalyses = currentUser.role === UserRole.ADMIN 
      ? analyses 
      : analyses.filter(a => a.consultantId === currentUser.id);
    
    const totalAnalyses = visibleAnalyses.length;
    const completed = visibleAnalyses.filter(a => a.status === 'Completed').length;
    const drafts = visibleAnalyses.filter(a => a.status === 'Draft').length;
    
    const byConsultant = analyses.reduce((acc, curr) => {
      acc[curr.consultantName] = (acc[curr.consultantName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return (
      <div className="space-y-6 animate-fade-in">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white">
          Olá, <span className="text-zucchetti-blue dark:text-blue-400">{currentUser.name.split(' ')[0]}</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-zucchetti-blue dark:border-blue-500 transition-colors">
            <p className="text-gray-500 dark:text-gray-400 mb-1">Total de Fichas</p>
            <p className="text-4xl font-bold text-gray-800 dark:text-white">{totalAnalyses}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-zucchetti-yellow dark:border-yellow-400 transition-colors">
            <p className="text-gray-500 dark:text-gray-400 mb-1">Finalizadas</p>
            <p className="text-4xl font-bold text-gray-800 dark:text-white">{completed}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-gray-400 dark:border-gray-500 transition-colors">
            <p className="text-gray-500 dark:text-gray-400 mb-1">Rascunhos em Aberto</p>
            <p className="text-4xl font-bold text-gray-800 dark:text-white">{drafts}</p>
          </div>
        </div>

        {currentUser.role === UserRole.ADMIN && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm mt-8 overflow-x-auto transition-colors">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Volume por Consultor</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
               {Object.entries(byConsultant).map(([name, count]) => (
                 <div key={name} className="p-4 bg-gray-50 dark:bg-slate-700 rounded-lg flex justify-between items-center border border-transparent dark:border-slate-600">
                    <span className="text-sm text-gray-500 dark:text-gray-300">{name}</span>
                    <span className="text-2xl font-bold text-zucchetti-blue dark:text-blue-300">{count}</span>
                 </div>
               ))}
            </div>
          </div>
        )}
      </div>
    );
};

export default Dashboard;
