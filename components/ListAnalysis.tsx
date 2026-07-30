import React, { useState } from 'react';
import { User, UserRole, AnalysisData } from '../types';

interface ListAnalysisProps {
    currentUser: User;
    analyses: AnalysisData[];
    onOpenAnalysis: (analysis: AnalysisData) => void;
}

const ListAnalysis: React.FC<ListAnalysisProps> = ({ currentUser, analyses, onOpenAnalysis }) => {
    const [search, setSearch] = useState('');
    
    const list = analyses
        .filter(a => currentUser.role === UserRole.ADMIN || a.consultantId === currentUser.id)
        .filter(a => a.clientName.toLowerCase().includes(search.toLowerCase()) || a.industry.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden animate-fade-in border border-transparent dark:border-slate-700 transition-colors">
            <div className="p-6 border-b dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">Fichas de Análise</h2>
                <div className="relative w-full md:w-64">
                    <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                    <input 
                        type="text" 
                        placeholder="Buscar cliente ou ramo..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border dark:border-slate-600 rounded-lg focus:outline-none focus:border-zucchetti-blue dark:focus:border-blue-500 bg-white dark:bg-slate-900 text-gray-800 dark:text-white transition-colors"
                    />
                </div>
            </div>
            
            <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px]">
                    <thead className="bg-gray-50 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-sm">
                        <tr>
                            <th className="p-4">Consultor</th>
                            <th className="p-4">Cliente</th>
                            <th className="p-4">CNPJ</th>
                            <th className="p-4">Ramo</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Produto</th>
                            <th className="p-4">Data</th>
                            <th className="p-4">Ação</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-slate-700">
                        {list.map(item => (
                            <tr key={item.id} className="hover:bg-blue-50 dark:hover:bg-slate-700/50 transition-colors">
                                <td className="p-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-zucchetti-blue text-white flex items-center justify-center text-xs font-bold">
                                            {item.consultantName.charAt(0)}
                                        </div>
                                        {item.consultantName}
                                    </div>
                                </td>
                                <td className="p-4 font-semibold text-gray-800 dark:text-white">{item.clientName}</td>
                                <td className="p-4 text-sm font-mono text-gray-600 dark:text-gray-400">{item.cnpj || '-'}</td>
                                <td className="p-4 text-sm text-gray-600 dark:text-gray-400">{item.industry}</td>
                                <td className="p-4">
                                     <span className={`px-2 py-1 rounded text-xs font-bold border ${item.status === 'Draft' ? 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800' : 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'}`}>
                                        {item.status === 'Draft' ? 'Rascunho' : 'Finalizado'}
                                     </span>
                                </td>
                                <td className="p-4">
                                    {item.recommendedProduct ? (
                                        <span className="bg-blue-100 dark:bg-blue-900/30 text-zucchetti-blue dark:text-blue-300 px-2 py-1 rounded text-xs font-bold border border-blue-200 dark:border-blue-800">
                                            {item.recommendedProduct}
                                        </span>
                                    ) : (
                                        <span className="text-gray-400 text-xs">-</span>
                                    )}
                                </td>
                                <td className="p-4 text-sm text-gray-600 dark:text-gray-400">{item.createdAt}</td>
                                <td className="p-4">
                                    <button 
                                        onClick={() => onOpenAnalysis(item)}
                                        className="text-zucchetti-blue dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1"
                                    >
                                        <i className={`fas ${item.status === 'Draft' ? 'fa-edit' : 'fa-eye'}`}></i>
                                        {item.status === 'Draft' ? 'Continuar' : 'Ver'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {list.length === 0 && (
                            <tr>
                                <td colSpan={6} className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhuma ficha encontrada.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ListAnalysis;
