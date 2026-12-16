/* ==========================================
   PET VIRTUAL - JAVASCRIPT PARA GITHUB PAGES
   Não precisa de servidor Python.
   ========================================== */

"use strict";

const CHAVE_STORAGE = "petVirtualDados_v1";
const TIPOS = {
  gato: "Gatinho",
  coelho: "Coelho",
  urso: "Ursinho"
};
const CORES = {
  verde: "Verde",
  rosa: "Rosa",
  azul: "Azul",
  laranja: "Laranja"
};
const STATUS = {
  alimentacao: "Alimentação",
  energia: "Energia",
  diversao: "Diversão",
  higiene: "Higiene"
};
const PERDA_POR_MINUTO = {
  alimentacao: 3,
  energia: 2,
  diversao: 4,
  higiene: 2
};
const EFEITOS = {
  alimentar: { alimentacao: 30, higiene: -5 },
  brincar: { diversao: 30, energia: -15, alimentacao: -10 },
  banho: { higiene: 100, diversao: -5 }
};
const FRASES = {
  alimentar: nome => `${nome} comeu tudo. Que delícia!`,
  brincar: nome => `${nome} correu atrás da bolinha.`,
  banho: nome => `${nome} tomou banho e ficou cheiroso.`
};
const HUMORES = {
  feliz: ["Feliz", "Adoro quando você cuida de mim!"],
  normal: ["Tranquilo", "Está tudo bem por aqui."],
  faminto: ["Com fome", "Minha barriga está roncando..."],
  cansado: ["Cansado", "Estou com muito sono..."],
  sujo: ["Sujo", "Acho que preciso de um banho."],
  entediado: ["Entediado", "Vamos brincar? Que tédio!"],
  dormindo: ["Dormindo", "Zzz... Zzz..."]
};

const app = document.getElementById("app");
let pet = carregarPet();
let ultimaMensagem = null;
let efeitoAtual = "";
let efeitoTimer = null;

function limitar(valor) {
  return Math.max(0, Math.min(100, valor));
}

function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[caractere]);
}

function carregarPet() {
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE);
    return salvo ? JSON.parse(salvo) : null;
  } catch (erro) {
    console.error("Não foi possível carregar o pet:", erro);
    return null;
  }
}

function salvarPet() {
  if (pet) {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(pet));
  } else {
    localStorage.removeItem(CHAVE_STORAGE);
  }
}

function registrar(texto) {
  const hora = new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit", minute: "2-digit"
  });
  pet.diario.unshift({ hora, texto });
  pet.diario = pet.diario.slice(0, 5);
}

function adotar(nome, tipo, cor) {
  const agora = Date.now();
  pet = {
    nome, tipo, cor,
    alimentacao: 80,
    energia: 80,
    diversao: 80,
    higiene: 80,
    dormindo: false,
    cuidados: 0,
    nascimento: agora,
    atualizado: agora,
    diario: [],
    mensagem: { tipo: "sucesso", texto: `${nome} chegou em casa. Agora é com você!` }
  };
  registrar(pet.mensagem.texto);
  salvarPet();
  renderizar();
}

function passarTempo() {
  if (!pet) return;
  const agora = Date.now();
  const minutos = Math.max(0, (agora - pet.atualizado) / 60000);
  if (minutos <= 0) return;

  Object.entries(PERDA_POR_MINUTO).forEach(([chave, perda]) => {
    if (pet.dormindo && chave === "energia") {
      pet[chave] = limitar(pet[chave] + 10 * minutos);
    } else {
      pet[chave] = limitar(pet[chave] - perda * minutos);
    }
  });
  pet.atualizado = agora;

  if (pet.dormindo && pet.energia >= 100) {
    pet.dormindo = false;
    const texto = `${pet.nome} acordou sozinho.`;
    registrar(texto);
    pet.mensagem = { tipo: "sucesso", texto };
  }
  salvarPet();
}

function calcularHumor() {
  if (pet.dormindo) return "dormindo";
  if (pet.alimentacao < 30) return "faminto";
  if (pet.energia < 25) return "cansado";
  if (pet.higiene < 30) return "sujo";
  if (pet.diversao < 30) return "entediado";
  const media = Object.keys(STATUS).reduce((soma, chave) => soma + pet[chave], 0) / 4;
  return media >= 70 ? "feliz" : "normal";
}

function calcularFase() {
  if (pet.cuidados < 10) return ["filhote", "Filhote"];
  if (pet.cuidados < 25) return ["jovem", "Jovem"];
  return ["adulto", "Adulto"];
}

function formatarIdade() {
  const minutos = Math.floor((Date.now() - pet.nascimento) / 60000);
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
}

function realizarAcao(acao) {
  if (!pet) return;
  passarTempo();
  const nome = pet.nome;
  let tipo = "sucesso";
  let texto = "";

  if (acao === "dormir") {
    if (pet.dormindo) {
      pet.dormindo = false;
      texto = `${nome} acordou e espreguiçou.`;
    } else if (pet.energia >= 90) {
      tipo = "aviso";
      texto = `${nome} não está com sono agora.`;
    } else {
      pet.dormindo = true;
      texto = `${nome} foi dormir. Boa noite!`;
    }
  } else if (!Object.prototype.hasOwnProperty.call(EFEITOS, acao)) {
    tipo = "aviso";
    texto = "Ação desconhecida.";
  } else if (pet.dormindo) {
    tipo = "aviso";
    texto = `Shhh! ${nome} está dormindo.`;
  } else if (acao === "alimentar" && pet.alimentacao >= 90) {
    tipo = "aviso";
    texto = `${nome} está de barriga cheia.`;
  } else if (acao === "brincar" && pet.energia < 20) {
    tipo = "aviso";
    texto = `${nome} está cansado demais.`;
  } else if (acao === "banho" && pet.higiene >= 90) {
    tipo = "aviso";
    texto = `${nome} já está limpinho.`;
  } else {
    Object.entries(EFEITOS[acao]).forEach(([chave, valor]) => {
      pet[chave] = limitar(pet[chave] + valor);
    });
    texto = FRASES[acao](nome);
    efeitoAtual = acao === "alimentar" ? "comendo" : acao === "brincar" ? "brincando" : "banhando";
    if (efeitoTimer) clearTimeout(efeitoTimer);
    efeitoTimer = setTimeout(() => {
      efeitoAtual = "";
      renderizar();
    }, 4200);
  }

  if (tipo === "sucesso") {
    pet.cuidados += 1;
    registrar(texto);
  }
  pet.mensagem = { tipo, texto };
  salvarPet();
  renderizar();
}

function petDesenhado(classes = "") {
  return `
    <div class="pet ${escaparHTML(pet ? pet.tipo : "gato")} ${escaparHTML(pet ? pet.cor : "verde")} ${classes}">
      <span class="orelha esquerda"></span>
      <span class="orelha direita"></span>
      <span class="cauda"></span>
      <div class="corpo">
        <span class="olho esquerdo"></span>
        <span class="olho direito"></span>
        <span class="bochecha esquerda"></span>
        <span class="bochecha direita"></span>
        <span class="focinho"></span>
        <span class="nariz"></span>
        <span class="boca"></span>
        <span class="dentes"></span>
        <span class="bigode esquerdo"></span>
        <span class="bigode direito"></span>
      </div>
      <span class="pata esquerda"></span>
      <span class="pata direita"></span>
    </div>`;
}

function mostrarMensagem(mensagem) {
  if (!mensagem) return "";
  return `<p class="mensagem ${mensagem.tipo}">${escaparHTML(mensagem.texto)}</p>`;
}

function renderAdocao() {
  app.innerHTML = `
    <header class="topo">
      <div class="topo-conteudo">
        <div class="marca">🐾 <strong>Pet</strong> Virtual</div>
        <div class="topo-info">Adote, cuide e acompanhe seu bichinho!</div>
      </div>
    </header>
    <main class="container">
      <section class="apresentacao">
        <span class="selo">ADOÇÃO VIRTUAL</span>
        <h1>Seu novo amigo está <span class="destaque">esperando por você!</span></h1>
        <p>Escolha seu bichinho, dê um nome e prepare-se para cuidar dele.</p>
      </section>

      <form class="adocao" id="form-adocao">
        <label class="rotulo" for="nome">Qual será o nome do seu pet?</label>
        <input type="text" id="nome" name="nome" minlength="2" maxlength="15" placeholder="Digite um nome" required>

        <fieldset>
          <legend class="rotulo">Escolha seu bichinho</legend>
          <div class="opcoes-tipo">
            <input type="radio" id="tipo-gato" name="tipo" value="gato" checked>
            <label class="cartao-tipo" for="tipo-gato"><span class="vitrine">🐱</span>Gatinho</label>
            <input type="radio" id="tipo-coelho" name="tipo" value="coelho">
            <label class="cartao-tipo" for="tipo-coelho"><span class="vitrine">🐰</span>Coelho</label>
            <input type="radio" id="tipo-urso" name="tipo" value="urso">
            <label class="cartao-tipo" for="tipo-urso"><span class="vitrine">🐻</span>Ursinho</label>
          </div>
        </fieldset>

        <fieldset>
          <legend class="rotulo">Escolha a cor</legend>
          <div class="opcoes-cor">
            <input type="radio" id="cor-verde" name="cor" value="verde" checked>
            <label class="amostra" for="cor-verde" style="--cor-pet:#7bd389">Verde</label>
            <input type="radio" id="cor-rosa" name="cor" value="rosa">
            <label class="amostra" for="cor-rosa" style="--cor-pet:#f7a1c4">Rosa</label>
            <input type="radio" id="cor-azul" name="cor" value="azul">
            <label class="amostra" for="cor-azul" style="--cor-pet:#7cc4f5">Azul</label>
            <input type="radio" id="cor-laranja" name="cor" value="laranja">
            <label class="amostra" for="cor-laranja" style="--cor-pet:#ffb067">Laranja</label>
          </div>
        </fieldset>

        <div id="mensagem-adocao"></div>
        <button class="botao" type="submit">Adotar meu bichinho ❤️</button>
      </form>

      <section class="regras">
        <h2>Como cuidar do seu pet?</h2>
        <ul>
          <li>🍎 Alimente para matar a fome.</li>
          <li>⚽ Brinque para se divertir.</li>
          <li>🛁 Dê banho para manter a higiene.</li>
          <li>🌙 Deixe dormir para recuperar energia.</li>
        </ul>
      </section>
    </main>
    <footer class="rodape"><p>Pet Virtual © 2026</p><p>Feito com carinho para os amantes de animais.</p></footer>`;

  document.getElementById("form-adocao").addEventListener("submit", evento => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const nome = String(dados.get("nome") || "").trim();
    const tipo = dados.get("tipo");
    const cor = dados.get("cor");
    const aviso = document.getElementById("mensagem-adocao");
    if (nome.length < 2 || nome.length > 15) {
      aviso.innerHTML = mostrarMensagem({ tipo: "aviso", texto: "O nome precisa ter de 2 a 15 caracteres." });
      return;
    }
    if (!TIPOS[tipo] || !CORES[cor]) {
      aviso.innerHTML = mostrarMensagem({ tipo: "aviso", texto: "Escolha o tipo e a cor do seu pet." });
      return;
    }
    adotar(nome, tipo, cor);
  });
}

function renderPainel() {
  const humor = calcularHumor();
  const [humorNome, fala] = HUMORES[humor];
  const [fase, faseNome] = calcularFase();
  const cenario = pet.dormindo ? "noite" : "dia";
  const botaoSono = pet.dormindo ? "Acordar" : "Dormir";

  const barras = Object.entries(STATUS).map(([chave, rotulo]) => {
    const valor = Math.round(pet[chave]);
    const nivel = valor >= 60 ? "alto" : valor >= 30 ? "medio" : "baixo";
    return `<li class="status"><span class="status-nome">${rotulo}</span><span class="status-valor">${valor}%</span><span class="barra"><span class="nivel ${nivel}" style="width:${valor}%"></span></span></li>`;
  }).join("");

  const diario = pet.diario.map(item =>
    `<li><span class="hora">${escaparHTML(item.hora)}</span>${escaparHTML(item.texto)}</li>`
  ).join("");

  app.innerHTML = `
    <header class="topo">
      <div class="topo-conteudo">
        <div class="marca">🐾 <strong>Pet</strong> Virtual</div>
        <div class="topo-info">Um amigo precisa do seu cuidado todos os dias!</div>
      </div>
    </header>
    <main class="container">
      <section class="apresentacao">
        <span class="selo">MEU PET VIRTUAL</span>
        <h1>Cuide bem do seu <span class="destaque">melhor amigo!</span></h1>
        <p>Acompanhe as necessidades e mantenha seu bichinho feliz.</p>
      </section>

      <section class="painel">
        <div class="cenario ${cenario} ${efeitoAtual}">
          <p class="fala">${escaparHTML(fala)}</p>
          ${petDesenhado(`${humor} ${fase}`)}
          <div class="interacao ${efeitoAtual}" aria-hidden="true">
            <span class="tigela"></span><span class="chuveiro"></span>
            <span class="gotas"></span><span class="espuma"></span>
            <span class="bolhas"></span><span class="bola"></span><span class="som"></span>
          </div>
          <div class="chao"></div>
        </div>

        <section class="ficha">
          <h1>${escaparHTML(pet.nome)}</h1>
          <ul class="etiquetas">
            <li>${TIPOS[pet.tipo]}</li>
            <li>${CORES[pet.cor]}</li>
            <li>${faseNome}</li>
            <li>${humorNome}</li>
          </ul>
          <p class="dados">Idade: <strong id="idade-pet">${formatarIdade()}</strong> · Cuidados: <strong>${pet.cuidados}</strong></p>
          ${mostrarMensagem(pet.mensagem)}
          <h2>Necessidades</h2>
          <ul class="lista-status">${barras}</ul>
          <h2>O que deseja fazer?</h2>
          <div class="acoes">
            <button type="button" data-acao="alimentar">🍎 Alimentar</button>
            <button type="button" data-acao="brincar">⚽ Brincar</button>
            <button type="button" data-acao="banho">🛁 Dar banho</button>
            <button type="button" data-acao="dormir">🌙 ${botaoSono}</button>
          </div>
          <button type="button" class="botao-sair" id="reiniciar">Recomeçar / Adotar outro pet</button>
        </section>

        <section class="diario">
          <h2>📖 Diário de cuidados</h2>
          <ol>${diario || "<li>Nenhuma atividade registrada ainda.</li>"}</ol>
        </section>
      </section>
    </main>
    <footer class="rodape"><p>Pet Virtual © 2026</p><p>Cuide, brinque e acompanhe o crescimento do seu bichinho.</p></footer>`;

  app.querySelectorAll("[data-acao]").forEach(botao => {
    botao.addEventListener("click", () => realizarAcao(botao.dataset.acao));
  });
  document.getElementById("reiniciar").addEventListener("click", () => {
    if (confirm("Tem certeza de que deseja recomeçar e adotar outro pet?")) {
      pet = null;
      efeitoAtual = "";
      salvarPet();
      renderizar();
    }
  });
  pet.mensagem = null;
  salvarPet();
}

function renderizar() {
  if (pet) {
    passarTempo();
    renderPainel();
  } else {
    renderAdocao();
  }
}

// Atualiza as necessidades e a idade enquanto a página está aberta.
renderizar();
setInterval(() => {
  if (!pet) return;
  passarTempo();
  const idade = document.getElementById("idade-pet");
  if (idade) idade.textContent = formatarIdade();
  // Atualiza o painel quando alguma necessidade muda de faixa ou o pet acorda.
  renderizar();
}, 10000);
