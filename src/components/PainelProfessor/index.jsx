import React, { useState, useEffect, useCallback } from 'react';

export default function PainelProfessor({ professorLogado, aoClicarNoChat, aoSair }) {
    const [alunos, setAlunos] = useState([]);
    const [turmas, setTurmas] = useState([]); // 📚 Lista as turmas existentes
    
    // Controle de Abas do Formulário à esquerda: 'turma' ou 'cadastro'
    const [abaAtiva, setAbaAtiva] = useState('turma');

    // Estados do Formulário de Turma
    const [nomeTurma, setNomeTurma] = useState('');
    const [alunosSelecionados, setAlunosSelecionados] = useState([]);
    const [idTurmaEmEdicao, setIdTurmaEmEdicao] = useState(null);

    // Estados do Formulário de Cadastro de Usuários (Novo)
    const [novoTipo, setNovoTipo] = useState('aluno'); // 'aluno' ou 'professor'
    const [novoNome, setNovoNome] = useState('');
    const [novoEmail, setNovoEmail] = useState('');
    const [novaSenha, setNovaSenha] = useState('');

    // 📱 Estado para monitorar se a tela é mobile
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const urlBase = process.env.REACT_APP_URL_BASE || 'http://localhost:3000';

    // Busca os alunos disponíveis para matrícula
    const buscarAlunos = useCallback(() => {
        fetch(`${urlBase}/alunos`)
            .then(r => r.json())
            .then(dados => setAlunos(Array.isArray(dados) ? dados : []))
            .catch(err => console.error("Erro ao buscar alunos:", err));
    }, [urlBase]);

    useEffect(() => {
        buscarAlunos();
    }, [buscarAlunos]);

    // Busca as turmas que pertencem a este professor
    const buscarTurmas = useCallback(async () => {
        try {
            const dados = await fetch(`${urlBase}/turmas`).then(r => r.json());
            if (Array.isArray(dados)) {
                const minhasTurmas = dados.filter(t => t.professorResponsavelId === professorLogado._id || t.professor === professorLogado._id);
                setTurmas(minhasTurmas);
            }
        } catch (err) {
            console.error("Erro ao buscar turmas:", err);
        }
    }, [urlBase, professorLogado]);

    useEffect(() => {
        buscarTurmas();
    }, [buscarTurmas]);

    const iniciarEdicao = (turma) => {
        setAbaAtiva('turma'); // Garante que abre a aba certa
        setIdTurmaEmEdicao(turma._id);
        setNomeTurma(turma.nome);
        setAlunosSelecionados(turma.alunosIds || []);
    };

    const limparFormularioTurma = () => {
        setIdTurmaEmEdicao(null);
        setNomeTurma('');
        setAlunosSelecionados([]);
    };

    const limparFormularioCadastro = () => {
        setNovoNome('');
        setNovoEmail('');
        setNovaSenha('');
    };

    // Submissão: Criar ou Atualizar Turma
    const handleSalvarTurma = async (e) => {
        e.preventDefault();
        const corpoRequisicao = {
            nome: nomeTurma,
            anoLetivo: 2026,
            professorResponsavelId: professorLogado._id,
            alunosIds: alunosSelecionados
        };

        try {
            let url = `${urlBase}/turmas`;
            let metodo = 'POST';

            if (idTurmaEmEdicao) {
                url = `${urlBase}/turmas/${idTurmaEmEdicao}`;
                metodo = 'PUT';
            }

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(corpoRequisicao)
            }).then(r => r.json());

            if (res.error) {
                alert(`Erro: ${res.error}`);
                return;
            }

            alert(idTurmaEmEdicao ? 'Turma atualizada com sucesso!' : 'Turma criada com sucesso!');
            limparFormularioTurma();
            buscarTurmas();
        } catch (err) {
            alert('Falha ao processar requisição na API.');
        }
    };

    // Submissão: Cadastrar Aluno ou Professor (Novo)
    const handleCadastrarUsuario = async (e) => {
        e.preventDefault();
        const rotaCadastro = novoTipo === 'aluno' ? '/alunos' : '/professores';

        try {
            const res = await fetch(`${urlBase}${rotaCadastro}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nome: novoNome, email: novoEmail, senha: novaSenha })
            }).then(r => r.json());

            if (res.error) {
                alert(`Erro ao cadastrar: ${res.error}`);
                return;
            }

            alert(`${novoTipo === 'aluno' ? 'Aluno' : 'Professor'} cadastrado com sucesso!`);
            limparFormularioCadastro();
            
            // Se cadastrou um aluno, atualiza a lista de alunos do campo select
            if (novoTipo === 'aluno') buscarAlunos();

        } catch (err) {
            alert('Erro de conexão ao tentar cadastrar usuário.');
        }
    };

    return (
        <div style={{ 
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', 
            maxWidth: isMobile ? '100vw' : '950px', 
            margin: '0 auto', 
            minHeight: '100vh', 
            display: 'flex', 
            flexDirection: 'column', 
            backgroundColor: '#f0f2f5' 
        }}>
            
            {/* Topo do Painel */}
            <div style={{ backgroundColor: '#075e54', padding: '15px', color: '#fff', display: 'flex', justifycontent: 'space-between', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: '18px' }}>{professorLogado?.nome || 'Professor'}</h3>
                    <small style={{ color: '#b3d4d0' }}>Painel de Gestão Acadêmica</small>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={aoClicarNoChat} style={{ backgroundColor: '#00a884', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}>
                        Conversas 💬
                    </button>
                    {aoSair && (
                        <button onClick={aoSair} style={{ backgroundColor: '#d9534f', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}>
                            Sair
                        </button>
                    )}
                </div>
            </div>

            {/* Conteúdo Principal */}
            <div style={{ display: 'flex', gap: '20px', flexDirection: isMobile ? 'column' : 'row', padding: '20px', flex: 1 }}>
                
                {/* Coluna Esquerda: Formulários com sistema de Abas */}
                <div style={{ flex: 1.2, backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden', height: 'fit-content' }}>
                    
                    {/* Botões seletores de tarefas (Abas) */}
                    <div style={{ display: 'flex', backgroundColor: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
                        <button 
                            type="button" 
                            onClick={() => setAbaAtiva('turma')}
                            style={{ flex: 1, padding: '12px', border: 'none', backgroundColor: abaAtiva === 'turma' ? '#fff' : 'transparent', color: abaAtiva === 'turma' ? '#075e54' : '#666', fontWeight: 'bold', cursor: 'pointer', borderBottom: abaAtiva === 'turma' ? '3px solid #075e54' : 'none' }}
                        >
                            📚 Turmas
                        </button>
                        <button 
                            type="button" 
                            onClick={() => setAbaAtiva('cadastro')}
                            style={{ flex: 1, padding: '12px', border: 'none', backgroundColor: abaAtiva === 'cadastro' ? '#fff' : 'transparent', color: abaAtiva === 'cadastro' ? '#075e54' : '#666', fontWeight: 'bold', cursor: 'pointer', borderBottom: abaAtiva === 'cadastro' ? '3px solid #075e54' : 'none' }}
                        >
                            👤 Matricular Usuários
                        </button>
                    </div>

                    <div style={{ padding: '20px' }}>
                        {/* ABA 1: GERENCIAR TURMAS */}
                        {abaAtiva === 'turma' && (
                            <form onSubmit={handleSalvarTurma}>
                                <h3 style={{ margin: '0 0 15px', color: '#075e54' }}>
                                    {idTurmaEmEdicao ? '🔄 Atualizar Turma' : '✨ Configurar Nova Turma'}
                                </h3>
                                
                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 'bold' }}>Nome da Disciplina:</label>
                                <input placeholder="Ex: Engenharia de Software II" value={nomeTurma} onChange={e => setNomeTurma(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '15px', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid #ccc', outline: 'none' }} />

                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 'bold' }}>Alunos Matriculados (Ctrl para vários):</label>
                                <select multiple value={alunosSelecionados} onChange={e => setAlunosSelecionados(Array.from(e.target.selectedOptions, o => o.value))} style={{ width: '100%', height: '140px', marginBottom: '20px', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', outline: 'none' }}>
                                    {alunos.map(a => (
                                        <option key={a._id} value={a._id}>{a.nome} ({a.email})</option>
                                    ))}
                                </select>

                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button type="submit" style={{ flex: 2, padding: '12px', backgroundColor: idTurmaEmEdicao ? '#0275d8' : '#075e54', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        {idTurmaEmEdicao ? 'Salvar Alterações' : 'Criar Turma & Chat'}
                                    </button>
                                    {idTurmaEmEdicao && (
                                        <button type="button" onClick={limparFormularioTurma} style={{ flex: 1, padding: '12px', backgroundColor: '#f44336', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Cancelar</button>
                                    )}
                                </div>
                            </form>
                        )}

                        {/* ABA 2: CADASTRAR ALUNO / PROFESSOR */}
                        {abaAtiva === 'cadastro' && (
                            <form onSubmit={handleCadastrarUsuario}>
                                <h3 style={{ margin: '0 0 15px', color: '#075e54' }}>👤 Incluir no Sistema</h3>
                                
                                <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                                    <button type="button" onClick={() => setNovoTipo('aluno')} style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', backgroundColor: novoTipo === 'aluno' ? '#00a884' : '#eee', color: novoTipo === 'aluno' ? '#fff' : '#333', fontWeight: 'bold', cursor: 'pointer' }}>Novo Aluno</button>
                                    <button type="button" onClick={() => setNovoTipo('professor')} style={{ flex: 1, padding: '8px', borderRadius: '20px', border: 'none', backgroundColor: novoTipo === 'professor' ? '#00a884' : '#eee', color: novoTipo === 'professor' ? '#fff' : '#333', fontWeight: 'bold', cursor: 'pointer' }}>Novo Professor</button>
                                </div>

                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 'bold' }}>Nome Completo:</label>
                                <input placeholder="Ex: Maria Souza" value={novoNome} onChange={e => setNovoNome(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '15px', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid #ccc', outline: 'none' }} />

                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 'bold' }}>E-mail Institucional:</label>
                                <input type="email" placeholder="nome@faculdade.com" value={novoEmail} onChange={e => setNovoEmail(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '15px', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid #ccc', outline: 'none' }} />

                                <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 'bold' }}>Senha de Acesso:</label>
                                <input type="password" placeholder="Mínimo 6 caracteres" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} required style={{ width: '100%', padding: '10px', marginBottom: '20px', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid #ccc', outline: 'none' }} />

                                <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#075e54', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                    Efetuar Cadastro Oficial
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                {/* Coluna Direita: Lista de Turmas Existentes */}
                <div style={{ flex: 1, backgroundColor: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ margin: '0 0 15px', color: '#075e54', borderBottom: '2px solid #f5f5f5', paddingBottom: '8px' }}>
                        📚 Minhas Turmas Ativas
                    </h3>
                    {turmas.length === 0 ? (
                        <p style={{ color: '#8696a0', fontSize: '14px', textAlign: 'center', padding: '20px' }}>Nenhuma turma cadastrada por você ainda.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {turmas.map(turma => (
                                <div key={turma._id} style={{ padding: '12px', border: '1px solid #eee', borderRadius: '6px', backgroundColor: '#fafafa', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ flex: 1, marginRight: '10px' }}>
                                        <strong style={{ color: '#333', display: 'block', fontSize: '15px' }}>{turma.nome}</strong>
                                        <span style={{ display: 'block', fontSize: '12px', color: '#777', marginTop: '2px' }}>
                                            {turma.alunosIds?.length || 0} aluno(s) inscrito(s)
                                        </span>
                                    </div>
                                    <button 
                                        onClick={() => iniciarEdicao(turma)} 
                                        style={{ backgroundColor: '#f0ad4e', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
                                    >
                                        Editar
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}