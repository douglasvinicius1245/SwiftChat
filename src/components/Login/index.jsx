import React, { useState } from 'react';

const REACT_APP_URL_BASE = process.env.REACT_APP_URL_BASE || 'http://localhost:3000';

export default function Login({ onLoginSucesso }) {
    // Estados do fluxo de Login tradicional
    const [tipo, setTipo] = useState('aluno'); // 'aluno' ou 'professor'
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [erro, setErro] = useState('');
    const [carregando, setCarregando] = useState(false);

    // Estados do fluxo integrado: 'autenticacao' ou 'configurar_perfil'
    const [etapa, setEtapa] = useState('autenticacao'); 
    const [dadosProvisorios, setDadosProvisorios] = useState(null);

    // Estados do ProfileSetup (Novo Perfil)
    const [nomeNovo, setNomeNovo] = useState('');
    const [papelNovo, setPapelNovo] = useState('student'); // student ou teacher

    // --- EXECUTA O LOGIN TRADICIONAL ---
    const handleLoginTradicional = async (e) => {
        e.preventDefault();
        setErro('');
        setCarregando(true);

        const rota = tipo === 'aluno' ? '/login/aluno' : '/login/professor';

        try {
            const resposta = await fetch(`${REACT_APP_URL_BASE}${rota}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, senha })
            }).then(r => r.json());

            if (resposta.error || resposta.mensagemErro) {
                const mensagem = (resposta.error || resposta.mensagemErro || '').toLowerCase();
                if (mensagem.includes('não encontrado') || mensagem.includes('not found')) {
                    setDadosProvisorios({ email, id: `usr_${Date.now()}` });
                    setEtapa('configurar_perfil');
                    return;
                }
                
                setErro(resposta.error || resposta.mensagemErro || 'Credenciais inválidas.');
                return;
            }

            if (resposta && resposta._id) {
                try {
                    const idDoUsuario = resposta._id;

                    // Vinculação/Criação automática da sala no Login tradicional
                    await fetch(`${REACT_APP_URL_BASE}/chats/salas`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            nome: "Sala Geral dos Alunos",
                            descricao: "Canal oficial de boas-vindas do SwiftChat!",
                            criadorId: idDoUsuario,   
                            membrosIds: [idDoUsuario] 
                        })
                    });
                } catch(e) {
                    console.error("Falha silenciosa ao tentar criar a sala padrão no login:", e);
                }
                
                onLoginSucesso({ ...resposta });
            } else {
                setErro('Usuário ou senha inválidos.');
            }
        } catch (err) {
            setErro('Falha na conexão com a API. Verifique se o servidor está rodando.');
        } finally {
            setCarregando(false);
        }
    };

    // --- CADASTRAR NOVO PERFIL CASO NÃO EXISTA ---
    const handleCriarPerfil = async (e) => {
        e.preventDefault();
        if (!nomeNovo.trim()) return;
        setCarregando(true);
        setErro('');

        const rotaCadastro = papelNovo === 'student' ? '/alunos' : '/professores';
        
        try {
            const respostaCadastro = await fetch(`${REACT_APP_URL_BASE}${rotaCadastro}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    idOriginal: dadosProvisorios.id,
                    nome: nomeNovo,
                    email: email,
                    senha: senha || '123456', 
                    points: 0,
                    badges: [],
                    completedMissions: []
                })
            }).then(r => r.json());

            if (respostaCadastro.error) {
                setErro(`Erro ao criar perfil: ${respostaCadastro.error}`);
                setEtapa('autenticacao');
            } else if (respostaCadastro && respostaCadastro._id) {
                
                // 🚀 SOLUÇÃO DO PROBLEMA: Agora a sala também é criada imediatamente após o cadastro!
                try {
                    const idDoNovoUsuario = respostaCadastro._id;

                    await fetch(`${REACT_APP_URL_BASE}/chats/salas`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            nome: "Sala Geral dos Alunos",
                            descricao: "Canal oficial de boas-vindas do SwiftChat!",
                            criadorId: idDoNovoUsuario,   
                            membrosIds: [idDoNovoUsuario] 
                        })
                    });
                } catch(e) {
                    console.error("Falha silenciosa ao tentar criar a sala padrão no cadastro:", e);
                }

                // Perfil criado e sala vinculada com sucesso! Efetua o login direto
                onLoginSucesso({ 
                    ...respostaCadastro, 
                    papel: papelNovo === 'student' ? 'aluno' : 'professor' 
                });
            } else {
                setErro('Resposta inesperada do servidor ao criar perfil.');
                setEtapa('autenticacao');
            }
        } catch (err) {
            setErro('Erro na conexão com a API ao tentar salvar o perfil.');
            setEtapa('autenticacao');
        } finally {
            setCarregando(false);
        }
    };

    // --- RENDERIZAÇÃO CONDICIONAL DE ETAPAS ---
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans animate-fade-in">
            
            {/* ETAPA 1: TELA DE LOGIN TRADICIONAL */}
            {etapa === 'autenticacao' && (
                <form onSubmit={handleLoginTradicional} className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full space-y-5 border border-gray-100">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-slate-800">Portal Acadêmico</h2>
                        <p className="text-sm text-gray-500 mt-1">Conecte-se para acessar o SwiftChat</p>
                    </div>

                    {erro && (
                        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl text-center font-medium border border-red-100">
                            {erro}
                        </div>
                    )}

                    {/* Alternador de Perfil (Aluno / Professor) */}
                    <div className="flex gap-2 bg-gray-100 p-1.5 rounded-xl">
                        <button 
                            type="button" 
                            onClick={() => setTipo('aluno')} 
                            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${tipo === 'aluno' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Sou Aluno
                        </button>
                        <button 
                            type="button" 
                            onClick={() => setTipo('professor')} 
                            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${tipo === 'professor' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Sou Professor
                        </button>
                    </div>

                    {/* Inputs */}
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">E-mail Institucional</label>
                            <input 
                                type="email" 
                                placeholder="nome@escola.com" 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Senha de Acesso</label>
                            <input 
                                type="password" 
                                placeholder="••••••••" 
                                value={senha} 
                                onChange={e => setSenha(e.target.value)} 
                                required 
                                className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all"
                            />
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={carregando}
                        className={`w-full py-3 rounded-xl font-bold text-white transition-all shadow-md active:scale-[0.98] disabled:opacity-50 ${tipo === 'aluno' ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'}`}
                    >
                        {carregando ? 'Verificando...' : 'Entrar no Sistema'}
                    </button>

                    <div className="text-center pt-2">
                        <button 
                            type="button"
                            onClick={() => {
                                setDadosProvisorios({ email: '', id: `usr_${Date.now()}` });
                                setEtapa('configurar_perfil');
                            }}
                            className="text-xs text-indigo-500 hover:underline font-medium"
                        >
                            Não tem uma conta? Cadastre-se aqui
                        </button>
                    </div>
                </form>
            )}

            {/* ETAPA 2: CONFIGURAÇÃO DE NOVO PERFIL */}
            {etapa === 'configurar_perfil' && (
                <form onSubmit={handleCriarPerfil} className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full space-y-5 border border-gray-100 animate-fade-in">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-slate-800">Conclua seu Perfil Swift</h2>
                        <p className="text-sm text-gray-500 mt-1">Configuração rápida para o seu primeiro acesso</p>
                    </div>

                    {erro && (
                        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl text-center font-medium border border-red-100">
                            {erro}
                        </div>
                    )}

                    <div className="bg-indigo-50 p-3 rounded-xl text-indigo-700 text-xs font-medium text-center">
                        Vinculando o e-mail: <span className="font-bold">{email || 'Novo Cadastro'}</span>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Seu Nome Completo</label>
                        <input 
                            type="text" 
                            value={nomeNovo} 
                            onChange={e => setNomeNovo(e.target.value)} 
                            required 
                            className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400 transition-all" 
                            placeholder="Ex: Lucas Silva" 
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Seu Email</label>
                        <input 
                            type="email" 
                            placeholder="nome@email.com" 
                            value={email} 
                            onChange={e => setEmail(e.target.value)} 
                            required 
                            className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Senha de Acesso</label>
                        <input 
                            type="password" 
                            placeholder="••••••••" 
                            value={senha} 
                            onChange={e => setSenha(e.target.value)} 
                            required 
                            className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Quem é você na Escola?</label>
                        <div className="flex gap-2">
                            <button 
                                type="button" 
                                onClick={() => setPapelNovo('student')} 
                                className={`flex-1 py-2.5 rounded-xl border font-bold transition-all text-sm ${papelNovo === 'student' ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                            >
                                Estudante
                            </button>
                            <button 
                                type="button" 
                                onClick={() => setPapelNovo('teacher')} 
                                className={`flex-1 py-2.5 rounded-xl border font-bold transition-all text-sm ${papelNovo === 'teacher' ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-100' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                            >
                                Professor
                            </button>
                        </div>
                    </div>

                    <div className="pt-2 space-y-2">
                        <button 
                            type="submit" 
                            disabled={carregando}
                            className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-900 shadow-md active:scale-[0.98] disabled:opacity-50 transition-all"
                        >
                            {carregando ? 'Salvando Perfil...' : 'Criar Conta e Entrar'}
                        </button>
                        
                        <button 
                            type="button"
                            onClick={() => { setEtapa('autenticacao'); setErro(''); }}
                            className="w-full bg-transparent text-gray-500 py-2 rounded-xl text-xs font-semibold hover:text-gray-700 transition-all"
                        >
                            Voltar para o Login
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}