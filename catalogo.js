// A revisão nas URLs faz o navegador buscar as imagens atualizadas.
// Monta os dados de um capítulo a partir do número e da extensão das imagens. A página 00 é a capa.
function chapter(number, extension, name, revision) {
  const folder = "arte/capitulo-" + number + "/";
  const image = page => folder + "pagina-" + String(page).padStart(2, "0") + "." + extension + (revision ? "?v=" + revision : "");
  return {
    id: "ultima-luz-cap-" + number,
    type: "quadrinho",
    title: "A Última Luz — Capítulo " + number,
    label: "Capítulo " + number,
    name,
    arc: number <= 5 ? "Arco 1 - A usina" : number <= 10 ? "Arco 2 — O Último Aviso" : number <= 15 ? "Arco 3 — A escola" : number <= 20 ? "Arco 4 — O shopping" : number <= 25 ? "Arco 5 — Nosso Lar" : "Arco 6 — Separados",
    revision: revision || "original",
    updatedAt: [5, 8, 10].includes(number) ? "2026-11-18" : null,
    cover: image(0),
    pages: Array.from({ length: 26 }, (_, page) => ({
      image: image(page),
      label: page === 0 ? "Capa" : page + " / 25"
    }))
  };
}

// Catálogo que vem junto com o site. O app.js lê esta lista para mostrar as obras na estante.
window.ESTANTE_INICIAL = [
  {
    id: "ultima-luz",
    type: "quadrinho",
    title: "A Última Luz",
    cover: "arte/capa-ultima-luz.jpg",
    summary: "O mundo conhecido acabou. Em meio a uma cidade tomada pelos mortos, sobreviver é só o começo.",
    // A ordem desta lista define a ordem em que as capas aparecem na tela de capítulos.
    chapters: [chapter(1, "jpg", "Acorda, Celina", "8c16d9ff2076"), chapter(2, "webp", "Vamos juntos", "eb5d7a092f3d"), chapter(3, "webp", "Reencontro sob cerco", "51dd45e333e6"), chapter(4, "webp", "O que resta", "37d2d984c218"), chapter(5, "webp", "Uma noite de cada vez", "09daa6a8f3dd"), chapter(6, "webp", "Cada um por um lado", "0e7b8b3eb4c9"), chapter(7, "webp", "Do outro lado da grade"), chapter(8, "webp", "Antes do fim do mês", "2140f6c76775"), chapter(9, "webp", "Depois do clarão"), chapter(10, "webp", "A gente pode dividir", "b018268bf72b"), chapter(11, "webp", "Tem lugar", "28d44c80b2e2"), chapter(12, "webp", "A escola", "d029efffd14b"), chapter(13, "webp", "O acolhimento", "17ac51de7144"), chapter(14, "webp", "A voz da Elisabeth", "ad8c6082b2a6"), chapter(15, "webp", "Perdidos", "1f18df5cbe6e"), chapter(16, "webp", "A despedida", "09a1b5f60b2f"), chapter(17, "webp", "As luzes do shopping", "3e34c7f00909"), chapter(18, "webp", "Um lugar seguro", "ce00e475c08b"), chapter(19, "webp", "Minha casa", "1425e47e9168"), chapter(20, "webp", "Por enquanto", "eeb43b4c8b2c"), chapter(21, "webp", "Três meses depois", "4ef1d28b1cfa"), chapter(22, "webp", "Sobreviventes", "c2ff1b08c608"), { ...chapter(23, "webp", "Passado não tão distante", "6d0a663e2658"), spoilerCover: true }, chapter(24, "webp", "Depois da calmaria", "f7a6eed53a30"), chapter(25, "webp", "A sós", "95ae8fb8c26d"), chapter(26, "webp", "Apenas começando", "6d8500d3667c"), { ...chapter(27, "webp", "Dia de sofrimentos", "a8445e8f64e7"), spoilerCover: true }, chapter(28, "webp", "À beira do colapso", "9a172f8a1304"), chapter(29, "webp", "Não há mais volta", "c7331362127b"), chapter(30, "webp", "O preço de sobreviver", "b8d5ad01a4a8")]
  },
  {
    // O livro de poesia usa uma imagem por página para preservar a diagramação do PDF.
    id: "poesia",
    updatedAt: "2026-11-27",
    type: "poesia",
    title: "O diário perdido dos meus poemas",
    cover: "arte/diario/pagina-001.webp?v=808e0f4634a7",
    summary: "Um livro de poesia sobre amor, saudade e dor.",
    // Sumário do PDF. Os números apontam para as páginas originais.
    contents: [
      {
        title: "Abertura",
        entries: [
          [1, "Capa"],
          [2, "Sumário"],
          [6, "Introdução"],
        ]
      },
      {
        title: "Parte 1 · Prazer eu",
        entries: [
          [7, "Parte 1 · Prazer eu"],
          [8, "O sol e a lua"],
          [9, "Ilustração 01"],
          [10, "Apenas um olhar"],
          [11, "Sou quem sou"],
          [12, "Campos de flores"],
          [13, "Ilustração 02"],
          [14, "Lembranças de um amor não tão distante"],
          [15, "Ilustração 03"],
          [16, "Me sinto amargo"],
          [17, "Happy birthday"],
          [18, "Referências"],
          [19, "Mais um mês"],
          [20, "Achei que me amava"],
          [21, "Vilão"],
          [22, "Constelação"],
          [23, "Ilustração 04"],
          [24, "Desculpas"],
          [25, "Vida repleta de falhas"],
          [26, "Dia a dia"],
          [27, "Mudanças"],
          [28, "1"],
          [29, "Apaixonado"],
          [30, "Lua"],
          [31, "Ilustração 05"],
          [32, "A chuva cai lá fora"],
          [33, "Ilustração 06"],
          [34, "Íris"],
          [35, "Ilustração 07"],
          [36, "Desabafo"],
          [37, "Me deixa cuidar de você"],
          [38, "Violetas"],
          [39, "Ilustração 08"],
          [40, "Nós dois"],
        ]
      },
      {
        title: "Parte 2 · Lágrimas de amor ou dor?",
        entries: [
          [41, "Parte 2 · Lágrimas de amor ou dor?"],
          [42, "Você"],
          [43, "Vô"],
          [44, "Aurora boreal"],
          [45, "Ilustração 09"],
          [46, "Tudo melhorou"],
          [47, "Sou seu"],
          [48, "Seu cabelo cacheado"],
          [49, "Eu acho que tô bem"],
          [50, "Porque eu te amo?"],
          [51, "Para bem longe daqui"],
          [52, "Sempre foi você"],
          [53, "Tentação"],
          [54, "Aqueles olhos"],
          [55, "Me diga"],
          [56, "Pesadelos"],
          [57, "Ilustração 10"],
          [58, "Minha linda garota"],
          [59, "Não fica longe"],
          [60, "Lar"],
          [61, "Dimensão"],
          [62, "Obra de arte"],
          [63, "Ilustração 11"],
          [64, "Dependência emocional"],
          [65, "Milhões de pensamentos"],
          [66, "Minha amiga morte"],
          [67, "Ilustração 12"],
          [68, "Nunca foi você"],
          [69, "Sabotar"],
          [70, "Saudades"],
        ]
      },
      {
        title: "Parte 3 · Ódio ou amor?",
        entries: [
          [71, "Parte 3 · Ódio ou amor?"],
          [72, "Despedida"],
          [73, "Gritos"],
          [74, "Esquentadinha"],
          [75, "Um dia ao seu lado"],
          [76, "Apenas uma noite"],
          [77, "Ilustração 13"],
          [78, "Morena bonita"],
          [79, "Não estou mais sozinho"],
          [80, "Brilha brilha"],
          [81, "Ilustração 14"],
          [82, "temporal"],
          [83, "Ódio e orgulho"],
          [84, "Meu tambor"],
          [85, "Ilustração 15"],
          [86, "Simplesmente ela"],
          [87, "Seu poeta"],
          [88, "Piratas"],
          [89, "Ilustração 16"],
          [90, "Amor e dor"],
          [91, "Ilustração 17"],
          [92, "6"],
          [93, "Ilustração 18"],
          [94, "Meu tchan"],
          [95, "Ilustração 19"],
          [96, "Plano A"],
          [97, "Escritor"],
          [98, "Você me faz esquecer"],
          [99, "Ficar sozinho foi um presente."],
          [100, "Ódio"],
          [101, "Mais uma noite ao seu lado"],
          [102, "Porque?"],
          [103, "Perdido"],
        ]
      },
      {
        title: "Parte 4 · FIM?",
        entries: [
          [104, "Parte 4 · FIM?"],
          [105, "AnaLu"],
          [106, "Umbanda"],
          [107, "Ilustração 20"],
          [108, "Vagando pelo espaço"],
          [109, "Ilustração 21"],
          [110, "Grande estrago"],
          [111, "Juntos"],
          [112, "Minha cura"],
          [113, "Acorrentado"],
          [114, "Princesa"],
          [115, "Ilustração 22"],
          [116, "A última flecha"],
          [117, "Ilustração 23"],
          [118, "Não era suficiente"],
          [119, "Vazio"],
          [120, "Rei dos mares"],
          [121, "Ilustração 24"],
          [122, "A poesia cura"],
          [123, "Ao seu lado"],
          [124, "A gente"],
          [125, "Cansei"],
          [126, "Flor"],
          [127, "Ilustração 25"],
          [128, "Não aguento"],
          [129, "Escuridão"],
          [130, "Exausto"],
          [131, "Não me deixe só"],
          [132, "Vô"],
          [133, "Ilustração 26"],
          [134, "Eu te julgava"],
          [135, "Minha mulher"],
          [136, "Segundos paro o fim"],
          [137, "Agradecimento"],
        ]
      },
    ],
    pages: Array.from({ length: 137 }, (_, index) => ({
      image: "arte/diario/pagina-" + String(index + 1).padStart(3, "0") + ".webp?v=808e0f4634a7",
      text: window.POEMAS_TEXTO?.[index] || null
    }))
  }
];
