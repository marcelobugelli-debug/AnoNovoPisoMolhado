// =====================================================================
//  CONFIGURAÇÃO DO MURAL — troque aqui o nome, os textos e as cores.
//  Tudo o que aparece no telão, no celular, na moldura e na moderação
//  vem deste arquivo. Não precisa mexer nos outros arquivos para trocar o tema.
// =====================================================================
window.PAINEL = {
  // Nome principal (telão, celular, moldura, título das abas)
  nome: 'Ano Novo Piso Molhado',

  // Título que aparece na aba do navegador
  tituloPagina: 'ANO NOVO PISO MOLHADO · 2027',

  // Ano que vai começar (aparece GRANDE no telão, no celular e nas molduras)
  ano: 2027,
  // Grupo de amigos
  grupo: 'Piso Molhado',
  // Momento da virada (horário de Brasília) para a contagem regressiva do telão
  virada: '2027-01-01T00:00:00-03:00',

  // Compatibilidade com as molduras antigas
  aniversariante: 'Piso Molhado',
  idade: '',

  // Frase curta abaixo do título no telão
  subtitulo: 'Ano Novo Piso Molhado ✨',

  // Texto da tela inicial do celular
  chamada: 'Tire sua foto, escolha a moldura e apareça no telão da virada!',

  // Frases da faixa animada da home do celular
  faixa: ['Tire sua foto', 'Grave um vídeo', 'Deixe um recado', 'Feliz 2027!'],

  // Mensagem que aparece no telão quando chega uma foto nova
  agradecimento: 'Feliz 2027, Piso Molhado! 🥂',

  // Texto da tela final do celular, depois de enviar
  enviado: 'Sua foto já está no telão. Feliz Ano Novo! 🥂',

  // Texto pequeno das molduras
  moldura: {
    linha1: 'ANO NOVO PISO MOLHADO',
    linha2: '',
  },

  // Cores: dourado, prata e branco sobre preto
  cores: {
    destaque: '#D4AF37',      // dourado
    destaqueClaro: '#E5E4E2', // prata clara
    destaqueEscuro: '#8C7A3E', // dourado escuro
    fundoTelao: '#07070A',    // preto
    texto: '#14141A',
  },

  // Sem artes de pessoas neste site
  artes: {},
  palco: [],
  fundo: [],

  // Nome do arquivo quando o convidado salva a foto
  arquivoFoto: 'ano-novo-piso-molhado-2027',

  // Figurinhas
  figurinhas: ['🥂', '🍾', '🎆', '🎇', '✨', '⭐', '🌟', '🎉', '🥳', '🕛', '💛', '🤍', '😎', '🔥', '💃', '🕺', '🌊', '💦'],

  // Vídeos dos convidados
  video: {
    texto: 'Ano Novo Piso Molhado 2027', // inscrição da moldura do vídeo
    maxSegundos: 15,            // duração máxima
    maxMB: 15,                  // tamanho máximo do arquivo
    somNoTelao: true,           // toca com som no telão depois de clicar em "ativar o som"
  },

  // Vitrine no telão: depois de quantos segundos sem foto nova começa a passar as antigas,
  // e quanto tempo cada uma fica. Use 0 em carrosselEsperaSegundos para desligar.
  carrosselEsperaSegundos: 20,
  carrosselTrocaSegundos: 7,

  // Música da comemoração. Deixe '' para usar a fanfarra gerada pelo próprio telão,
  // ou coloque um arquivo em public/ (ex.: '/musica.mp3').
  somComemoracao: '',
};

// ---- Aplica a configuração nas páginas (não precisa editar abaixo) ----
(function () {
  const C = window.PAINEL;
  const root = document.documentElement.style;
  root.setProperty('--accent', C.cores.destaque);
  root.setProperty('--accent-2', C.cores.destaqueClaro);
  root.setProperty('--accent-deep', C.cores.destaqueEscuro);
  root.setProperty('--bg', C.cores.fundoTelao);
  root.setProperty('--ink', C.cores.texto);
  // Tons claros derivados da cor de destaque (fundos, bordas)
  [['--tint-0', 6], ['--tint-1', 14], ['--tint-2', 24], ['--tint-3', 40]].forEach(([v, pct]) =>
    root.setProperty(v, `color-mix(in srgb, ${C.cores.destaque} ${pct}%, #fff)`));

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-cfg]').forEach((el) => {
      const v = el.dataset.cfg.split('.').reduce((o, k) => (o || {})[k], C);
      if (v != null) el.textContent = v;
    });
    const page = document.title.split('·').pop().trim();
    document.title = C.tituloPagina && page !== 'Moderação' ? C.tituloPagina : `${C.nome} · ${page}`;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = C.cores.destaque;
  });
})();
