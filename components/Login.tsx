import React, { useState } from 'react';
import { User, UserRole, MOCK_USERS } from '../types';
import { collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface LoginProps {
    onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
    const [isSignUp, setIsSignUp] = useState(false);
    
    // Form Inputs
    const [email, setEmail] = useState('thiago.amaral@zucchetti.com.br');
    const [password, setPassword] = useState('123');
    const [name, setName] = useState('');
    const [role, setRole] = useState<UserRole>(UserRole.CONSULTANT);
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail.endsWith('@zucchetti.com.br')) {
            setError('Por favor, informe um e-mail válido da Zucchetti (@zucchetti.com.br).');
            setLoading(false);
            return;
        }

        try {
            // 1. Check if user exists in Firestore
            const usersRef = collection(db, 'users');
            const q = query(usersRef, where('email', '==', cleanEmail));
            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                // User doc exists in Firestore, check password
                const userDoc = querySnapshot.docs[0];
                const userData = userDoc.data();

                if (userData.password === password) {
                    // Password matches, log in!
                    onLogin({
                        id: userDoc.id,
                        username: userData.username || cleanEmail.split('@')[0],
                        name: userData.name || 'Sem Nome',
                        role: userData.role || UserRole.CONSULTANT,
                        avatar: userData.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name || 'U')}&background=004A99&color=fff`,
                        password: userData.password
                    });
                } else {
                    setError('Senha incorreta. Por favor, tente novamente.');
                }
            } else {
                // 2. User doc not found in Firestore. Check if it matches a standard MOCK_USERS template
                const username = cleanEmail.split('@')[0];
                const matchingMock = MOCK_USERS.find(u => u.username === username);

                if (matchingMock && password === '123') {
                    // Automatically provision mock user into Firestore "users" collection
                    const userRef = doc(db, 'users', matchingMock.id);
                    await setDoc(userRef, {
                        uid: matchingMock.id,
                        name: matchingMock.name,
                        email: cleanEmail,
                        username: username,
                        role: matchingMock.role,
                        avatar: matchingMock.avatar,
                        password: '123'
                    });

                    onLogin({
                        ...matchingMock,
                        password: '123'
                    });
                } else {
                    setError('E-mail não cadastrado ou senha incorreta no banco de dados.');
                }
            }
        } catch (err: any) {
            console.error('Error on sign in: ', err);
            setError('Erro ao realizar login: ' + (err.message || 'Erro de conexão com o banco de dados.'));
        } finally {
            setLoading(false);
        }
    };

    const handleSignUpSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        const cleanEmail = email.trim().toLowerCase();
        if (!name.trim()) {
            setError('Por favor, informe seu nome completo.');
            setLoading(false);
            return;
        }

        if (!cleanEmail.endsWith('@zucchetti.com.br')) {
            setError('O cadastro é restrito a e-mails oficiais da Zucchetti (@zucchetti.com.br).');
            setLoading(false);
            return;
        }

        if (password.length < 3) {
            setError('A senha deve conter pelo menos 3 caracteres.');
            setLoading(false);
            return;
        }

        try {
            // Check if email already registered in Firestore
            const usersRef = collection(db, 'users');
            const q = query(usersRef, where('email', '==', cleanEmail));
            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                setError('Este e-mail já está cadastrado no sistema.');
                setLoading(false);
                return;
            }

            const username = cleanEmail.split('@')[0];
            const generatedId = `user_${Date.now()}`;
            const background = role === UserRole.ADMIN ? 'FFD100' : '004A99';
            const color = role === UserRole.ADMIN ? '000' : 'fff';
            const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=${background}&color=${color}`;

            // Store in Firestore
            const userRef = doc(db, 'users', generatedId);
            await setDoc(userRef, {
                uid: generatedId,
                name: name.trim(),
                email: cleanEmail,
                username: username,
                role: role,
                avatar: avatarUrl,
                password: password
            });

            setSuccess('Conta criada com sucesso! Redirecionando...');
            
            // Auto log in after 1 second
            setTimeout(() => {
                onLogin({
                    id: generatedId,
                    username: username,
                    name: name.trim(),
                    role: role,
                    avatar: avatarUrl,
                    password: password
                });
            }, 1000);

        } catch (err: any) {
            console.error('Error on sign up: ', err);
            setError('Falha ao cadastrar: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-zucchetti-blue to-blue-900 dark:from-slate-900 dark:to-black flex items-center justify-center p-4 transition-colors duration-500">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 max-w-md w-full border border-transparent dark:border-slate-700 animate-slide-up">
                
                <div className="text-center mb-6 animate-fade-in">
                    <img 
                        src="https://www.zucchetti.com.br/wp-content/uploads/2021/08/Logo-Zucchetti-Horizontal-Azul.png" 
                        alt="Zucchetti" 
                        className="h-14 mx-auto mb-4 dark:brightness-0 dark:invert transition-all hover:scale-105" 
                    />
                    <h1 className="text-3xl font-extrabold text-gray-800 dark:text-white tracking-tight">SmartConsult</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-xs font-semibold uppercase tracking-wider">
                        Consórcio de Diagnósticos • Login Integrado Cloud
                    </p>
                </div>

                {error && (
                    <div className="mb-4 p-3.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs rounded-xl border border-red-100 dark:border-red-900/30 flex items-center gap-2">
                        <span>⚠️</span>
                        <p className="flex-1 font-semibold">{error}</p>
                    </div>
                )}

                {success && (
                    <div className="mb-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs rounded-xl border border-emerald-100 dark:border-emerald-900/30 flex items-center gap-2">
                        <span>✅</span>
                        <p className="flex-1 font-semibold">{success}</p>
                    </div>
                )}

                {!isSignUp ? (
                    /* SIGN IN FORM */
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                E-mail Corporativo Zucchetti
                            </label>
                            <input 
                                type="email" 
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white font-mono text-sm"
                                placeholder="ex: thiago.amaral@zucchetti.com.br"
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                Senha de Acesso
                            </label>
                            <input 
                                type="password" 
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white font-mono text-sm"
                                placeholder="••••••"
                                disabled={loading}
                            />
                        </div>

                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 bg-zucchetti-blue hover:bg-blue-800 text-white font-bold rounded-xl transition shadow-lg flex justify-center items-center gap-2 disabled:opacity-50"
                        >
                            {loading ? 'Validando Acesso...' : 'Efetuar Login'}
                            {!loading && <i className="fas fa-sign-in-alt text-xs"></i>}
                        </button>
                    </form>
                ) : (
                    /* SIGN UP FORM */
                    <form onSubmit={handleSignUpSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                Nome Completo
                            </label>
                            <input 
                                type="text" 
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white font-sans"
                                placeholder="ex: Thiago Amaral"
                                disabled={loading}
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
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white font-mono text-sm"
                                placeholder="nome.sobrenome@zucchetti.com.br"
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                Senha de Acesso
                            </label>
                            <input 
                                type="password" 
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white font-mono text-sm"
                                placeholder="Mínimo de 3 caracteres"
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                Perfil / Cargo
                            </label>
                            <select 
                                value={role}
                                onChange={(e) => setRole(e.target.value as UserRole)}
                                className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:border-transparent outline-none text-gray-800 dark:text-white text-sm"
                                disabled={loading}
                            >
                                <option value={UserRole.CONSULTANT}>Consultor Comercial</option>
                                <option value={UserRole.ADMIN}>Administrador / Gestor</option>
                            </select>
                        </div>

                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 bg-zucchetti-blue hover:bg-blue-800 text-white font-bold rounded-xl transition shadow-lg flex justify-center items-center gap-2 disabled:opacity-50"
                        >
                            {loading ? 'Cadastrando Perfil...' : 'Registrar-se e Acessar'}
                            {!loading && <i className="fas fa-rocket text-xs"></i>}
                        </button>
                    </form>
                )}

                <div className="mt-6 flex justify-center text-xs">
                    <button 
                        onClick={() => {
                            setIsSignUp(!isSignUp);
                            setError('');
                            setSuccess('');
                        }}
                        disabled={loading}
                        className="text-zucchetti-blue dark:text-blue-400 hover:underline font-bold transition"
                    >
                        {isSignUp ? '⬅️ Já tem conta? Entrar' : '➕ Não tem conta? Registrar-se'}
                    </button>
                </div>



            </div>
        </div>
    );
};

export default Login;
