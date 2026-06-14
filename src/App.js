import React, { useState } from 'react';
import Login from './components/Login';
import SwiftChat from './bruto';

export default function App() {
    const [usuario, setUsuario] = useState(null); // Guarda o objeto do usuário logado do seu backend
    const [telaAtual, setTelaAtual] = useState('login'); // Controle de rotas: 'login' ou 'app'

    // Callback disparado quando o login no seu backend customizado dá certo
    const lidarComLoginSucesso = (dadosUsuario) => {
        // Mapeia as propriedades do seu banco de dados para o objeto esperado pelo SwiftChat
        const usuarioFormatado = {
            uid: dadosUsuario._id, // ID único do usuário no seu sistema
            email: dadosUsuario.email,
            role: dadosUsuario.papel || 'student', // Pode ser 'user' ou 'student'
            ...dadosUsuario
        };
        console.log(usuarioFormatado);
        
        
        setUsuario(usuarioFormatado);
        setTelaAtual('app'); // Redireciona direto para o ecossistema SwiftChat
    };

    // Callback para limpar a sessão e deslogar
    const lidarComLogout = () => {
        setUsuario(null);
        setTelaAtual('login');
    };

    return (
        <div className="w-full min-h-screen bg-gray-50 m-0 p-0">
            {/* Fluxo 1: Se não estiver logado, exibe a sua tela de Login padrão */}
            {telaAtual === 'login' && (
                <Login onLoginSucesso={lidarComLoginSucesso} />
            )}

            {/* Fluxo 2: Autenticado, renderiza o painel SwiftChat integrado com sua API */}
            {telaAtual === 'app' && usuario && (
                <SwiftChat 
                    usuarioLogado={usuario} 
                    aoSair={lidarComLogout} 
                />
            )}
        </div>
    );
}