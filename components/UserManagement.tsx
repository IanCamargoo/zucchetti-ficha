import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc,
  query,
  getDocs
} from 'firebase/firestore';
import { db } from '../firebase';

interface UserManagementProps {
  currentUser: User;
}

const UserManagement: React.FC<UserManagementProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // States for creation/edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.CONSULTANT);

  // Real-time listen to users in Firestore
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const uList: User[] = [];
        snapshot.forEach((snap) => {
          const data = snap.data();
          uList.push({
            id: snap.id,
            username: data.username || data.email?.split('@')[0] || 'usuario',
            name: data.name || 'Sem Nome',
            role: data.role || UserRole.CONSULTANT,
            avatar: data.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name || 'U')}&background=004A99&color=fff`,
            password: data.password || '123'
          });
        });
        setUsers(uList);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching users from firestore', err);
        setError('Erro ao carregar usuários do banco de dados.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const openAddModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole(UserRole.CONSULTANT);
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setName(user.name);
    // Construct email
    const userEmail = user.username.includes('@') ? user.username : `${user.username}@zucchetti.com.br`;
    setEmail(userEmail);
    setPassword(user.password || '');
    setRole(user.role);
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const handleSaveUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('O nome completo é obrigatório.');
      return;
    }

    if (!email.trim() || !email.endsWith('@zucchetti.com.br')) {
      setError('O e-mail deve ser um endereço válido da Zucchetti (@zucchetti.com.br).');
      return;
    }

    if (!editingUser && !password.trim()) {
      setError('A senha é obrigatória para novos usuários.');
      return;
    }

    try {
      const username = email.split('@')[0];
      const targetId = editingUser ? editingUser.id : `user_${Date.now()}`;
      const background = role === UserRole.ADMIN ? 'FFD100' : '004A99';
      const color = role === UserRole.ADMIN ? '000' : 'fff';
      const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=${background}&color=${color}`;

      const userRef = doc(db, 'users', targetId);
      
      const userData: any = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        username: username,
        role: role,
        avatar: avatarUrl,
      };

      // If password is changed or new
      if (password) {
        userData.password = password;
      } else if (editingUser) {
        // Keep existing password
        userData.password = editingUser.password || '123';
      }

      await setDoc(userRef, userData, { merge: true });

      setSuccess(`Usuário ${editingUser ? 'atualizado' : 'cadastrado'} com sucesso no Firestore!`);
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error saving user to Firestore: ', err);
      setError('Falha ao salvar usuário no Firestore: ' + err.message);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (user.id === currentUser.id) {
      alert('Você não pode excluir a si mesmo.');
      return;
    }

    const confirmDel = window.confirm(`Tem certeza de que deseja excluir o usuário "${user.name}"?`);
    if (!confirmDel) return;

    setError('');
    setSuccess('');

    try {
      await deleteDoc(doc(db, 'users', user.id));
      setSuccess(`Usuário "${user.name}" removido com sucesso.`);
    } catch (err: any) {
      console.error('Error deleting user: ', err);
      setError('Falha ao excluir usuário do Firestore: ' + err.message);
    }
  };

  // Filter users based on search
  const filteredUsers = users.filter((u) => {
    const userEmail = u.username.includes('@') ? u.username : `${u.username}@zucchetti.com.br`;
    return (
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.role.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Title & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <span className="p-2 bg-zucchetti-blue dark:bg-blue-900 text-white rounded-lg text-lg">👥</span>
            Gestão de Usuários Zucchetti
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            Administre consultores e gestores cadastrados no Banco de Dados Cloud.
          </p>
        </div>
        
        <button
          onClick={openAddModal}
          className="bg-zucchetti-blue hover:bg-blue-800 text-white font-bold py-2.5 px-5 rounded-xl transition shadow-md flex items-center gap-2 hover:scale-[1.02] text-sm"
        >
          <i className="fas fa-plus"></i> Novo Consultor/Admin
        </button>
      </div>

      {/* Notification banners */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/40 rounded-xl flex items-center gap-3 text-sm">
          <span className="font-bold">⚠️</span> {error}
        </div>
      )}
      {success && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30 rounded-xl flex items-center gap-3 text-sm">
          <span className="font-bold">✅</span> {success}
        </div>
      )}

      {/* Control Bar: Search & Quick Info */}
      <div className="flex bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
            <i className="fas fa-search"></i>
          </span>
          <input 
            type="text" 
            placeholder="Pesquisar por nome, e-mail ou cargo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg outline-none text-gray-800 dark:text-white focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 placeholder-gray-400 text-sm transition"
          />
        </div>

        <div className="text-xs font-mono text-gray-400 dark:text-gray-500 hidden sm:block">
          Total de usuários: <span className="font-bold text-gray-700 dark:text-gray-300">{filteredUsers.length}</span>
        </div>
      </div>

      {/* Users List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-zucchetti-blue"></div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400 font-semibold">Buscando consultores no banco de dados Zucchetti...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 text-gray-500 dark:text-gray-400">
          <div className="text-4xl mb-3">🔍</div>
          <p className="font-bold">Nenhum consultor encontrado.</p>
          <p className="text-xs mt-1 text-gray-400">Tente buscar por termos diferentes ou cadastre um novo consultor acima.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((u) => {
            const userEmail = u.username.includes('@') ? u.username : `${u.username}@zucchetti.com.br`;
            return (
              <div 
                key={u.id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="flex items-start gap-4">
                  <img 
                    src={u.avatar} 
                    alt={u.name} 
                    className="w-12 h-12 rounded-full shadow-inner border border-gray-100 dark:border-slate-600"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-gray-800 dark:text-white truncate text-base leading-snug">{u.name}</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-xs truncate mt-0.5 font-mono">{userEmail}</p>
                    
                    <div className="flex items-center gap-2 mt-2.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        u.role === UserRole.ADMIN 
                        ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30' 
                        : 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-400 border border-blue-200 dark:border-blue-900/30'
                      }`}>
                        {u.role === UserRole.ADMIN ? '🔑 Gestor / Admin' : '💼 Consultor'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50 dark:bg-slate-900/30 -mx-5 -mb-5 p-5 rounded-b-2xl">
                  <div className="text-[11px] text-gray-400">
                    Senha atual: <span className="font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-gray-200 dark:border-slate-700 font-semibold">{u.password || '—'}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(u)}
                      title="Editar Usuário / Senha"
                      className="p-1.5 text-gray-500 hover:text-zucchetti-blue dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded transition"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    {u.id !== currentUser.id && (
                      <button
                        onClick={() => handleDeleteUser(u)}
                        title="Excluir Usuário"
                        className="p-1.5 text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create or Edit User */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full border border-gray-100 dark:border-slate-700 animate-slide-up">
            
            <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center">
              <h2 className="text-lg font-black text-gray-800 dark:text-white flex items-center gap-2">
                <span>{editingUser ? '✏️ Editar Usuário' : '➕ Novo Usuário'}</span>
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSaveUserSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  Nome Completo
                </label>
                <input 
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ex: Thiago Amaral"
                  className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg outline-none text-gray-800 dark:text-white focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  E-mail Zucchetti
                </label>
                <input 
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome.sobrenome@zucchetti.com.br"
                  className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg outline-none text-gray-800 dark:text-white focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 flex justify-between items-center">
                  <span>Senha de Acesso</span>
                  {editingUser && <span className="text-[10px] text-gray-400 font-normal normal-case">(Deixe em branco para manter)</span>}
                </label>
                <input 
                  type="text"
                  required={!editingUser}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? "••••••" : "Defina a senha de acesso"}
                  className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg outline-none text-gray-800 dark:text-white focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                  Cargo / Perfil
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg outline-none text-gray-800 dark:text-white focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500"
                >
                  <option value={UserRole.CONSULTANT}>Consultor Comercial</option>
                  <option value={UserRole.ADMIN}>Administrador / Gestor</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-150 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg text-gray-700 dark:text-gray-200 transition text-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zucchetti-blue hover:bg-blue-800 text-white rounded-lg transition text-sm font-bold shadow-md"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default UserManagement;
