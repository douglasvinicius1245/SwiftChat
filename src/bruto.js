import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Home, MessageCircle, Award, User, LogOut, Send, PlusCircle, 
  ShieldCheck, Heart, Star, Zap, CheckCircle2, Loader2,
  Image as ImageIcon, X
} from 'lucide-react';

// --- CONSTANTS ---
const BADGES = [
  { id: 'b1', name: 'Semente da Paz', icon: <Heart className="text-pink-500" size={24} />, pointsRequired: 50, desc: 'Completou sua primeira missão positiva.' },
  { id: 'b2', name: 'Comunicador Ágil', icon: <Zap className="text-yellow-500" size={24} />, pointsRequired: 150, desc: 'Sempre ativo espalhando boas palavras.' },
  { id: 'b3', name: 'Estrela Guia', icon: <Star className="text-indigo-500" size={24} />, pointsRequired: 300, desc: 'Um verdadeiro exemplo para a turma.' },
  { id: 'b4', name: 'Guardião Swift', icon: <ShieldCheck className="text-emerald-500" size={24} />, pointsRequired: 500, desc: 'Defensor máximo do respeito escolar.' },
];

const TEACHERS = ['Profa. Ana (Port)', 'Prof. Marcos (Hist)', 'Profa. Julia (Cien)', 'Prof. Roberto (EdFis)', 'Prof. Carlos (Mat)'];
const STUDENTS = ['Lucas', 'Maria', 'João', 'Pedro', 'Sofia', 'Laura', 'Gabriel', 'Isabella', 'Matheus', 'Manuela', 'Arthur', 'Alice', 'Davi', 'Giovanna', 'Bernardo', 'Beatriz', 'Heitor', 'Mariana', 'Rafael', 'Lara'];

const SIMULATED_MISSIONS = [
  { id: 'sm1', title: 'Monitoria Solidária', desc: 'Ajudar um colega que está com dificuldade em alguma matéria.', points: 20, creatorName: TEACHERS[0], createdAt: Date.now() - 86400000 },
  { id: 'sm2', title: 'Palavras que Curam', desc: 'Fazer um elogio sincero a alguém que você não costuma conversar muito.', points: 15, creatorName: TEACHERS[2], createdAt: Date.now() - 172800000 },
  { id: 'sm3', title: 'Guardião do Recreio', desc: 'Convidar um aluno que está sozinho para participar do seu grupo no intervalo.', points: 30, creatorName: TEACHERS[3], createdAt: Date.now() - 259200000 },
  { id: 'sm4', title: 'Mediador da Paz', desc: 'Ajudar a resolver um desentendimento entre colegas com diálogo.', points: 50, creatorName: TEACHERS[1], createdAt: Date.now() - 345600000 },
  { id: 'sm5', title: 'Mural da Gratidão', desc: 'Postar um agradecimento público a um funcionário da escola no feed.', points: 20, creatorName: TEACHERS[4], createdAt: Date.now() - 432000000 }
];

const SIMULATED_POSTS = [
  { id: 'sp1', authorId: 'sim1', authorName: TEACHERS[0], role: 'teacher', content: 'Bom dia turma! Lembrem-se que as palavras têm poder. Usem o Swift Chat para espalhar coisas boas hoje! 🌟', image: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=600&q=80', likes: ['a','b','c'], createdAt: Date.now() - 3600000 },
  { id: 'sp2', authorId: 'sim2', authorName: STUDENTS[0], role: 'student', content: 'Muito obrigado ao Gabriel por me ajudar em matemática hoje! Salvou demais! 🚀', likes: ['d'], createdAt: Date.now() - 7200000 },
  { id: 'sp3', authorId: 'sim3', authorName: STUDENTS[1], role: 'student', content: 'Nossa equipe pro trabalho de Ciências já terminou. Quem precisar de ajuda pra montar o cartaz, pode me chamar!', likes: ['e','f'], createdAt: Date.now() - 10800000 },
  { id: 'sp4', authorId: 'sim4', authorName: TEACHERS[3], role: 'teacher', content: 'O torneio interclasse de hoje foi um exemplo de respeito. Parabéns a todas as equipes pelo fair play! ⚽', image: 'https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=600&q=80', likes: ['g','h','i','j'], createdAt: Date.now() - 14400000 },
  { id: 'sp5', authorId: 'sim5', authorName: STUDENTS[4], role: 'student', content: 'Alguém achou um estojo azul na quadra? O Heitor perdeu o dele.', likes: [], createdAt: Date.now() - 18000000 }
];

// --- MAIN COMPONENT ---
export default function SwiftChat({ usuarioLogado, aoSair }) {
  const urlBase = process.env.REACT_APP_URL_BASE || 'http://localhost:3000';

  console.log(usuarioLogado);
  
  // State Management vindo da sessão do seu Backend
  const [authUser, setAuthUser] = useState(usuarioLogado || { uid: 'usr_local', email: 'estudante@escola.com' }); 
  const [userData, setUserData] = useState(null); 
  const [loadingApp, setLoadingApp] = useState(true);
  
  const [currentView, setCurrentView] = useState('feed');
  const [posts, setPosts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [missions, setMissions] = useState([]);
  const [toast, setToast] = useState(null);

  const [rooms, setRooms] = useState([]); // Lista de salas na barra lateral
  const [activeRoomId, setActiveRoomId] = useState(null); // ID da sala selecionada

  function currentViewChange (view) {
    console.log("currentViewChange", view);
    setCurrentView(view);
  }

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Sincronização e Polling adaptados para Salas e Mensagens por ID
  const sincronizarDadosDoBanco = useCallback(async (isFirstLoad = false) => {
    if (!authUser) return;
    try {
      // 1. Perfil do Usuário Logado
      if (!userData) {
        const papelUsuario = authUser.role === 'teacher' || authUser.papel === 'professor' ? 'professores' : 'alunos';
        const respUser = await fetch(`${urlBase}/${papelUsuario}/${authUser.uid || authUser._id || authUser.id}`);
        const dadosUsuario = await respUser.json();
        
        if (dadosUsuario && !dadosUsuario.error) {
          setUserData({
            id: dadosUsuario._id || dadosUsuario.id,
            name: dadosUsuario.nome || dadosUsuario.name,
            role: dadosUsuario.papel || dadosUsuario.role,
            points: dadosUsuario.points || 0,
            badges: dadosUsuario.badges || [],
            completedMissions: dadosUsuario.completedMissions || []
          });
        }
      }
      
      // 2. Feed de Posts
      if (currentView === 'feed') {
        const resp = await fetch(`${urlBase}/posts`);
        if (resp.status === 304) return;
        const dadosPosts = await resp.json();
        if (Array.isArray(dadosPosts)) {
          const ordenados = dadosPosts.map(p => ({ id: p._id || p.id, ...p })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          if (JSON.stringify(ordenados) !== JSON.stringify(posts)) {
            setPosts(ordenados);
          }
        }
      }

      // 3. ABA DE CHAT EVOLUÍDA (Salas + Histórico de Mensagens)
      else if (currentView === 'chat') {
        const meuId = authUser._id || authUser.id || authUser.uid;

        // PARTE A: Buscar a lista de salas em que estou inserido (Roda sempre que estiver na aba chat)
        const respSalas = await fetch(`${urlBase}/chats/alunos/${meuId}`);
        if (respSalas.ok) {
          const dadosSalas = await respSalas.json();
          if (Array.isArray(dadosSalas) && JSON.stringify(dadosSalas) !== JSON.stringify(rooms)) {
            setRooms(dadosSalas);
            // Se houver salas e nenhuma estiver selecionada ainda, seleciona a primeira por padrão
            if (dadosSalas.length > 0 && !activeRoomId) {
              setActiveRoomId(dadosSalas[0]._id);
            }
          }
        }

        // PARTE B: Se existir uma sala selecionada, busca o histórico de mensagens dela
        if (activeRoomId) {
          const respMensagens = await fetch(`${urlBase}/chats/salas/${activeRoomId}/mensagens?limite=50`);
          if (respMensagens.ok) {
            const dadosMensagens = await respMensagens.json();
            if (Array.isArray(dadosMensagens)) {
              // Mapeia o _id e o remetente para manter compatibilidade visual
              const mensagensFormatadas = dadosMensagens.map(m => ({
                id: m._id,
                roomId: m.roomId,
                text: m.conteudo,
                senderId: m.remetente,
                createdAt: m.createdAt,
                // Opcional: Se o seu backend já popular o nome do remetente
                senderName: m.remetenteNome || (m.remetente === meuId ? 'Você' : 'Colega')
              }));

              // Trava anti-piscada para renderizar o chat apenas se houver novas mensagens
              if (JSON.stringify(mensagensFormatadas) !== JSON.stringify(messages)) {
                setMessages(mensagensFormatadas);
              }
            }
          }
        }
      }

      // 4. Painel de Missões
      else if (currentView === 'missions') {
        const resp = await fetch(`${urlBase}/missions`);
        if (resp.status === 304) return;
        const dadosMissoes = await resp.json();
        if (Array.isArray(dadosMissoes)) {
          const ordenadasMissions = dadosMissoes.map(mi => ({ id: mi._id || mi.id, ...mi })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          if (JSON.stringify(ordenadasMissions) !== JSON.stringify(missions)) {
            setMissions(ordenadasMissions);
          }
        }
      }
    } catch (err) {
      console.error("Erro na sincronização cíclica do Hub Swift:", err);
    } finally {
      if (isFirstLoad) {
        setLoadingApp(false);
      }
    }
    // Inclua as novas dependências do fluxo de chat para evitar o congelamento (Stale Closure)
  }, [authUser, urlBase, currentView, userData, posts, messages, missions, rooms, activeRoomId]);

  useEffect(() => {
    // Executa imediatamente avisando que é a carga inicial
    sincronizarDadosDoBanco(true);

    // Cria o pooling regular
    const intervaloRealtime = setInterval(() => {
      sincronizarDadosDoBanco(false);
    }, 10000);

    return () => clearInterval(intervaloRealtime);
  }, [sincronizarDadosDoBanco]);

  // --- ACTIONS ADAPTADAS PARA BACKEND CUSTOMIZADO ---
  const handleCompleteMission = async (mission) => {
    if (!userData || userData.completedMissions.includes(mission.id)) return;
    
    const newPoints = userData.points + mission.points;
    let newBadges = [...(userData.badges || [])];
    
    BADGES.forEach(badge => {
      if (newPoints >= badge.pointsRequired && !newBadges.includes(badge.id)) {
        newBadges.push(badge.id);
        showToast(`Nova insígnia desbloqueada: ${badge.name}! 🎉`, 'success');
      }
    });

    try {
      const rotaAtualizacao = userData.role === 'student' ? `/alunos/${userData.id}` : `/professores/${userData.id}`;
      await fetch(`${urlBase}${rotaAtualizacao}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points: newPoints,
          badges: newBadges,
          completedMissions: [...userData.completedMissions, mission.id]
        })
      });

      // Atualiza o estado da UI instantaneamente para melhor experiência do usuário
      setUserData(prev => ({ ...prev, points: newPoints, badges: newBadges, completedMissions: [...prev.completedMissions, mission.id] }));
      showToast(`Missão Concluída! +${mission.points} Pontos ✨`);
    } catch (e) {
      showToast('Erro ao atualizar progresso da missão.', 'error');
    }
  };

  const handleLogout = () => {
    if (aoSair) {
      aoSair();
    } else {
      setAuthUser(null);
      setUserData(null);
    }
  };

  if (loadingApp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 flex-col gap-4 text-indigo-500">
        <Loader2 size={48} className="animate-spin" />
        <p className="font-bold animate-pulse">Conectando ao Swift Chat através da API...</p>
      </div>
    );
  }

  // if (authUser && !userData) {
  //   return <ProfileSetup usuarioAutenticado={authUser} urlBase={urlBase} onComplete={() => sincronizarDadosDoBanco()} />;
  // }

  // if (!authUser) {
  //   handleLogout();
  //   return <div className="p-8 text-center text-red-500 font-bold">Por favor, realize o login para acessar o sistema.</div>;
  // }

  // --- SUB-COMPONENTS: VIEWS ---
  const FeedView = () => {
    const [newPost, setNewPost] = useState('');
    const [postImage, setPostImage] = useState(null);
    const [isPosting, setIsPosting] = useState(false);
    const fileInputRef = useRef(null);

    const allPosts = [...posts, ...SIMULATED_POSTS].sort((a, b) => b.createdAt - a.createdAt);

    const handleImageChange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600;
          let width = img.width;
          let height = img.height;
          
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          setPostImage(canvas.toDataURL('image/jpeg', 0.8));
        };
      };
    };

    const handlePost = async () => {
      if ((!newPost.trim() && !postImage) || isPosting) return;
      setIsPosting(true);
      try {
        await fetch(`${urlBase}/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            authorId: userData.id,
            authorName: userData.name,
            role: userData.role,
            content: newPost,
            image: postImage,
            likes: [],
            createdAt: Date.now()
          })
        });

        setNewPost('');
        setPostImage(null);
        sincronizarDadosDoBanco();
        showToast('Postado com sucesso!');
      } catch (e) {
        showToast('Erro ao criar publicação.', 'error');
      } finally {
        setIsPosting(false);
      }
    };

    const handleLike = async (post) => {
      if (String(post.id).startsWith('sp')) {
        showToast('Você curtiu o post da comunidade! ❤️');
        return;
      }

      const hasLiked = post.likes?.includes(userData.id);
      let newLikes = post.likes ? [...post.likes] : [];
      if (hasLiked) {
        newLikes = newLikes.filter(id => id !== userData.id);
      } else {
        newLikes.push(userData.id);
      }

      try {
        await fetch(`${urlBase}/posts/${post.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ likes: newLikes })
        });
        await sincronizarDadosDoBanco();
      } catch (e) {
        console.error("Erro na sincronização de curtidas", e);
      }
    };

    return (
      <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-indigo-50">
          <div className="flex gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0 ${userData?.role === 'teacher' ? 'bg-emerald-500' : 'bg-indigo-500'}`}>
              {userData?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div className="flex-1">
              <textarea 
                className="w-full bg-gray-50 rounded-xl p-3 outline-none resize-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all border border-transparent"
                rows="2"
                placeholder="Compartilhe uma frase positiva, ideia ou adicione uma foto..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                disabled={isPosting}
              />
              
              {postImage && (
                <div className="relative mt-2 inline-block">
                  <img src={postImage} alt="Preview" className="h-32 rounded-lg object-cover border border-gray-200" />
                  <button onClick={() => setPostImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-md">
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="flex justify-between items-center mt-2">
                <div>
                  <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} />
                  <button onClick={() => fileInputRef.current.click()} disabled={isPosting} className="text-gray-500 hover:text-indigo-500 flex items-center gap-1 text-sm font-medium transition-colors px-2 py-1 rounded-md hover:bg-indigo-50">
                    <ImageIcon size={18} /> Foto
                  </button>
                </div>
                <button onClick={handlePost} disabled={isPosting || (!newPost.trim() && !postImage)} className="bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
                  {isPosting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} 
                  Postar
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {allPosts.map(post => {
            const hasLiked = post.likes?.includes(userData?.uid);
            const timeString = new Date(post.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            
            return (
              <div key={post.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 transition-all hover:shadow-md">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${post.role === 'teacher' ? 'bg-emerald-500' : 'bg-indigo-400'}`}>
                      {post.authorName?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800 flex items-center gap-1">
                        {post.authorName}
                        {post.role === 'teacher' && <ShieldCheck size={14} className="text-emerald-500" title="Professor" />}
                      </h4>
                      <span className="text-xs text-gray-400">{timeString}</span>
                    </div>
                  </div>
                </div>
                {post.content && <p className="text-gray-700 leading-relaxed mb-4 whitespace-pre-wrap">{post.content}</p>}
                {post.image && (
                  <div className="mb-4 rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                    <img src={post.image} alt="Post" className="w-full h-auto max-h-96 object-contain" />
                  </div>
                )}
                <div className="flex items-center gap-4 text-sm text-gray-500 border-t pt-3">
                  <button onClick={() => handleLike(post)} className={`flex items-center gap-1 transition-colors ${hasLiked ? 'text-pink-500 font-bold' : 'hover:text-pink-500'}`}>
                    <Heart size={18} fill={hasLiked ? 'currentColor' : 'none'} /> 
                    {post.likes?.length || 0} Amei
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    );
  };

  const ChatView = () => {
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    const handleSendMessage = async (e, textoMensagem) => {
      e.preventDefault();
      if (!textoMensagem.trim() || !activeRoomId) return;

      const meuId = authUser._id || authUser.id || authUser.uid;

      try {
        const resposta = await fetch(`${urlBase}/chats/salas/${activeRoomId}/mensagens`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            remetenteId: meuId,
            conteudo: textoMensagem
          })
        }).then(r => r.json());

        if (!resposta.error) {
          // Otimismo na Interface: Formata a mensagem enviada e adiciona na tela na hora
          const novaMsg = {
            id: resposta._id || `temp_${Date.now()}`,
            roomId: activeRoomId,
            text: resposta.conteudo,
            senderId: meuId,
            senderName: 'Você',
            createdAt: new Date()
          };
          
          setMessages(prev => [...prev, novaMsg]);
        } else {
          alert("Erro ao enviar mensagem: " + resposta.error);
        }
      } catch (err) {
        console.error("Erro de conexão ao enviar mensagem:", err);
      }
    };

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-indigo-50 h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] flex flex-col overflow-hidden animate-fade-in">
        <div className="p-4 border-b bg-gradient-to-r from-indigo-50 to-blue-50 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white">
            <MessageCircle size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800">Sala Global Swift</h3>
            <p className="text-xs text-gray-500">Comunicação respeitosa sempre.</p>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map(msg => {
            const isMe = msg.authorId === userData.id;
            const timeString = new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm ${isMe ? 'bg-indigo-500 text-white rounded-br-none' : 'bg-white border border-gray-100 rounded-bl-none text-gray-800'}`}>
                  {!isMe && <span className="text-xs font-bold text-indigo-500 block mb-1">{msg.authorName}</span>}
                  <p className="leading-snug">{msg.text}</p>
                  <span className={`text-[10px] block mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>{timeString}</span>
                </div>
              </div>
            )
          })}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={(e) => handleSendMessage(e, newMessage)} className="p-3 bg-white border-t flex gap-2">
          <input type="text" className="flex-1 bg-gray-50 rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-indigo-100 transition-all" placeholder="Digite sua mensagem positiva..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />
          <button type="submit" disabled={!newMessage.trim()} className="bg-indigo-500 disabled:bg-gray-300 hover:bg-indigo-600 text-white w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105">
            <Send size={18} className="ml-1" />
          </button>
        </form>
      </div>
    );
  };

  const MissionsView = () => {
    const [newMissionTitle, setNewMissionTitle] = useState('');
    const [newMissionDesc, setNewMissionDesc] = useState('');
    const [newMissionPoints, setNewMissionPoints] = useState(10);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    const allMissions = [...missions, ...SIMULATED_MISSIONS].sort((a, b) => b.createdAt - a.createdAt);

    const handleCreateMission = async (e) => {
      e.preventDefault();
      if (!newMissionTitle || !newMissionDesc) return;
      setIsCreating(true);
      
      try {
        await fetch(`${urlBase}/missions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: newMissionTitle,
            desc: newMissionDesc,
            points: parseInt(newMissionPoints),
            creatorId: userData.id,
            creatorName: userData.name,
            createdAt: Date.now()
          })
        });

        setShowCreateForm(false);
        setNewMissionTitle('');
        setNewMissionDesc('');
        sincronizarDadosDoBanco();
        showToast('Missão escolar publicada!');
      } catch (e) {
        showToast('Erro ao criar missão.', 'error');
      } finally {
        setIsCreating(false);
      }
    };

    return (
      <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
        <div className="flex justify-between items-center bg-gradient-to-r from-emerald-400 to-teal-500 p-6 rounded-2xl text-white shadow-md">
          <div>
            <h2 className="text-2xl font-bold mb-1">Missões de Convivência</h2>
            <p className="opacity-90 text-sm">Cumpra missões, espalhe empatia e ganhe pontos!</p>
          </div>
          <div className="text-center bg-white/20 px-4 py-2 rounded-xl backdrop-blur-sm">
            <span className="block text-xs uppercase font-bold opacity-80">Seus Pontos</span>
            <span className="text-3xl font-extrabold flex items-center gap-1 justify-center">
              <Zap size={24} className="text-yellow-300" /> {userData.points}
            </span>
          </div>
        </div>

        {userData.role === 'teacher' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-emerald-100">
            <button onClick={() => setShowCreateForm(!showCreateForm)} className="w-full py-3 rounded-xl border-2 border-dashed border-emerald-300 text-emerald-600 font-bold flex items-center justify-center gap-2 hover:bg-emerald-50 transition-colors">
              <PlusCircle size={20} /> Adicionar Nova Missão
            </button>

            {showCreateForm && (
              <form onSubmit={handleCreateMission} className="mt-4 space-y-3 p-4 bg-emerald-50 rounded-xl">
                <input type="text" placeholder="Título da Missão" required className="w-full p-2 rounded-lg border-emerald-200 outline-none focus:ring-2 focus:ring-emerald-400" value={newMissionTitle} onChange={(e) => setNewMissionTitle(e.target.value)} />
                <textarea placeholder="Descrição da ação esperada..." required rows="2" className="w-full p-2 rounded-lg border-emerald-200 outline-none focus:ring-2 focus:ring-emerald-400 resize-none" value={newMissionDesc} onChange={(e) => setNewMissionDesc(e.target.value)} />
                <div className="flex flex-wrap gap-3 items-center">
                  <label className="text-sm font-medium text-emerald-800">Pontos:</label>
                  <input type="number" min="5" max="100" step="5" className="w-20 p-2 rounded-lg border-emerald-200 outline-none" value={newMissionPoints} onChange={(e) => setNewMissionPoints(e.target.value)} />
                  <div className="flex-1 text-right">
                    <button type="submit" disabled={isCreating} className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-bold transition-colors">
                      {isCreating ? 'Publicando...' : 'Publicar Missão'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allMissions.map(mission => {
            const isCompleted = userData.completedMissions?.includes(mission.id);
            return (
              <div key={mission.id} className={`relative overflow-hidden rounded-2xl p-5 border transition-all ${isCompleted ? 'bg-gray-50 border-gray-200 opacity-70' : 'bg-white border-indigo-100 shadow-sm hover:shadow-md hover:-translate-y-1'}`}>
                {isCompleted && (
                  <div className="absolute top-2 right-2 text-emerald-500 flex items-center gap-1 text-sm font-bold bg-emerald-50 px-2 py-1 rounded-lg">
                    <CheckCircle2 size={16} /> Concluída
                  </div>
                )}
                <div className="flex justify-between items-start mb-2 pr-20">
                  <h3 className={`font-bold text-lg ${isCompleted ? 'text-gray-500' : 'text-indigo-900'}`}>{mission.title}</h3>
                  <span className={`absolute top-5 right-5 font-extrabold flex items-center gap-1 px-2 py-1 rounded-lg text-sm ${isCompleted ? 'bg-gray-200 text-gray-500' : 'bg-yellow-100 text-yellow-700'}`}>
                    <Zap size={14} /> {mission.points} pt
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{mission.desc}</p>
                <div className="flex justify-between items-end mt-auto">
                  <span className="text-xs text-gray-400 italic">Por: Prof. {mission.creatorName || 'Administrador'}</span>
                  {userData.role === 'student' && !isCompleted && (
                    <button onClick={() => handleCompleteMission(mission)} className="bg-indigo-100 hover:bg-indigo-500 hover:text-white text-indigo-600 font-bold py-1.5 px-4 rounded-lg text-sm transition-colors">
                      Marcar como Feito
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    );
  };

  const ProfileView = () => {
    return (
      <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 text-center relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-indigo-500 to-blue-400 opacity-20"></div>
           <div className="relative z-10 flex flex-col items-center">
             <div className="w-24 h-24 bg-gradient-to-tr from-indigo-500 to-emerald-400 rounded-full flex items-center justify-center text-4xl text-white font-extrabold border-4 border-white shadow-lg mb-4">
               {userData.name?.charAt(0).toUpperCase()}
             </div>
             <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
               {userData.name}
               {userData.role === 'teacher' && <ShieldCheck size={20} className="text-emerald-500" title="Professor" />}
             </h2>
             <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-medium mt-2 capitalize">
               Perfil: {userData.role === 'student' ? 'Estudante' : 'Professor'}
             </span>
           </div>

           <div className="flex justify-center gap-8 mt-8 border-t pt-6">
              <div className="text-center">
                <span className="block text-3xl font-extrabold text-indigo-600">{userData.points}</span>
                <span className="text-sm text-gray-500 font-medium uppercase">Pontos Totais</span>
              </div>
              <div className="text-center">
                <span className="block text-3xl font-extrabold text-emerald-600">{userData.completedMissions?.length || 0}</span>
                <span className="text-sm text-gray-500 font-medium uppercase">Missões Feitas</span>
              </div>
           </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Award className="text-indigo-500" /> Coleção de Insígnias
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {BADGES.map(badge => {
              const isUnlocked = userData.badges?.includes(badge.id);
              return (
                <div key={badge.id} className={`bg-white rounded-2xl p-4 flex flex-col items-center text-center border transition-all ${isUnlocked ? 'border-indigo-100 shadow-sm hover:shadow-md' : 'border-dashed border-gray-200 opacity-60 grayscale'}`}>
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${isUnlocked ? 'bg-indigo-50 shadow-inner' : 'bg-gray-100'}`}>
                    {badge.icon}
                  </div>
                  <h4 className="font-bold text-gray-800 text-sm mb-1">{badge.name}</h4>
                  <p className="text-xs text-gray-500 leading-tight mb-2">{badge.desc}</p>
                  {!isUnlocked ? (
                    <span className="mt-auto text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-full flex items-center gap-1">
                      <Zap size={10} /> Em {badge.pointsRequired} pts
                    </span>
                  ) : (
                     <span className="mt-auto text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                       Desbloqueado!
                     </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    );
  };

  const navItems = [
    { id: 'feed', icon: <Home size={22} />, label: 'Feed' },
    { id: 'chat', icon: <MessageCircle size={22} />, label: 'Chat' },
    { id: 'missions', icon: <Zap size={22} />, label: 'Missões' },
    { id: 'profile', icon: <User size={22} />, label: 'Perfil' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 flex flex-col md:flex-row pb-16 md:pb-0">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Sidebar/Navbar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-100 p-4 flex flex-row md:flex-col justify-between items-center md:items-stretch fixed bottom-0 left-0 md:relative z-40 shadow-md md:shadow-none">
        <div className="hidden md:block mb-8">
          <h1 className="text-xl font-black text-indigo-600 tracking-wider">SWIFT CHAT</h1>
          <p className="text-xs text-gray-400">Ambiente Escolar Seguro</p>
        </div>
        <nav className="flex flex-row md:flex-col justify-around w-full gap-1 md:gap-2">
          {navItems.map(item => (
            <button key={item.id} onClick={() => currentViewChange(item.id)} className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${currentView === item.id ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'}`}>
              {item.icon} <span className="hidden md:inline">{item.label}</span>
            </button>
          ))}
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-red-500 hover:bg-red-50 transition-all">
            <LogOut size={22} /> <span className="hidden md:inline">Sair</span>
          </button>
        </nav>
      </aside>

      {/* Main Container Layout */}
      <main className="flex-1 p-4 md:p-8 max-w-4xl mx-auto w-full overflow-y-auto h-screen">
        {currentView === 'feed' && <FeedView />}
        {currentView === 'chat' && <ChatView />}
        {currentView === 'missions' && <MissionsView />}
        {currentView === 'profile' && <ProfileView />}
      </main>
    </div>
  );
}