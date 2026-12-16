// Busca elementos pelo id do HTML e guarda o estado da leitura, e dos filtros.
const $ = id => document.getElementById(id);
const categories = { quadrinho: "QUADRINHO", poesia: "POESIA" };
const catalog = [...window.ESTANTE_INICIAL];
let activeBook;
let activeSeries;
let pageIndex = 0;
let filter = "todos";
let touchStart;
let continuous = false;
let scrollFrame = 0;
let nextImage;
let poetryText = false;
const supportEmail = "liperosa1000@gmail.com";
let reportContext;

// A mesma regra de retomada atende à capa principal e ao cartão da estante.
function resumeTarget(book) {
  const reading = resumePoint(book);
  if (!reading) return null;
  const { entry, index } = reading;
  const following = book.chapters?.[book.chapters.indexOf(entry) + 1];
  return index === entry.pages.length - 1 && following ? { entry: following, index: 0 } : reading;
}

// Cria um elemento HTML e insere texto com textContent, sem interpretar o texto como código.
function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value) element.textContent = value;
  return element;
}

// Filtra a lista de obras e monta cada cartão com capa, sinopse e link de leitura.
function drawShelf() {
  updateComicButton();
  const books = catalog.filter(book => filter === "todos" || book.type === filter);
  $("books").replaceChildren(...books.map(book => {
    const card = node("article", "book");
    const cover = book.cover ? node("img", "book-cover") : node("div", "cover-placeholder", book.title);
    if (book.cover) {
      cover.src = book.cover;
      cover.alt = "";
      cover.loading = "lazy";
    } else {
      cover.setAttribute("aria-hidden", "true");
    }
    const info = node("div", "book-info");
    info.append(node("p", "eyebrow", categories[book.type]), node("h3", "", book.title));
    if (book.chapters) info.append(node("p", "book-label", book.chapters.length + (book.chapters.length === 1 ? " capítulo" : " capítulos")));
    else if (book.label) info.append(node("p", "book-label", book.label));
    info.append(node("p", "summary", book.summary));
    const route = book.chapters ? "#quadrinho/" + book.id : "#ler/" + book.id;
    if (book.chapters || book.pages?.length) {
      const link = node("a", "read-link", book.chapters ? "Ver capítulos →" : "Abrir e ler →");
      link.href = route;
      link.setAttribute("aria-label", link.textContent + " " + book.title);
      info.append(link);
    }
    const reading = resumeTarget(book);
    if (reading) {
      const { entry, index } = reading;
      const page = entry.pages[index];
      const pageName = page.label === "Capa" ? "capa" :
        "página " + (entry.label ? index : index + 1);
      const resume = node("a", "resume-link", "Continuar " + (entry.label ? entry.label.toLowerCase() + " · " : "lendo · ") + pageName);
      resume.href = "#ler/" + entry.id + "/" + (index + 1);
      resume.setAttribute("aria-label", resume.textContent + " de " + book.title);
      info.append(resume);
    }
    const coverLink = node("a", "cover-link");
    coverLink.href = route;
    coverLink.setAttribute("aria-label", book.title);
    coverLink.append(cover);
    card.append(coverLink, info);
    return card;
  }));
}

// Cria uma chave diferente por obra para salvar a última página neste navegador.
function storageKey(book) {
  return "estante-pagina-" + book.id;
}

// Reaproveita a página já guardada e identifica o último capítulo aberto.
function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savedPage(book) {
  const value = stored(storageKey(book));
  const index = Number(value);
  return value !== null && Number.isInteger(index) && index >= 0 && index < book.pages.length ? index : null;
}

function resumePoint(book) {
  const chapters = book.chapters;
  const lastChapter = chapters && stored("estante-capitulo-" + book.id);
  const entry = chapters ? chapters.find(chapter => chapter.id === lastChapter) ||
    [...chapters].reverse().find(chapter => savedPage(chapter) !== null) : book;
  if (!entry?.pages?.length) return null;
  const index = savedPage(entry);
  return index === null ? null : { entry, index };
}

// Guarda os capítulos conhecidos quando o visitante começa ou retoma a leitura.
// A comparação usa identificadores para detectar lançamentos futuros.
function knownChapters(series) {
  try {
    const ids = JSON.parse(stored("estante-conhecidos-" + series.id));
    return Array.isArray(ids) && ids.every(id => typeof id === "string") ? ids : null;
  } catch { return null; }
}

function rememberChapters(series) {
  try {
    localStorage.setItem("estante-novos-" + series.id, JSON.stringify(newChapters(series)));
    localStorage.setItem("estante-conhecidos-" + series.id, JSON.stringify(series.chapters.map(chapter => chapter.id)));
  } catch {}
}

// Preserva o aviso de cada lançamento até aquele capítulo ser aberto.
function newChapters(series) {
  const known = knownChapters(series);
  let pending = [];
  try {
    const value = JSON.parse(stored("estante-novos-" + series.id));
    if (Array.isArray(value)) pending = value;
  } catch {}
  return series.chapters.filter(chapter => savedPage(chapter) === null &&
    (pending.includes(chapter.id) || (known !== null && !known.includes(chapter.id))))
    .map(chapter => chapter.id);
}

function updateComicButton() {
  const series = catalog.find(book => book.id === "ultima-luz");
  if (!series) return;
  const reading = resumePoint(series);
  const link = $("comic-feature");
  $("comic-action").textContent = reading ? "Continuar… →" : "Ler o quadrinho →";
  link.href = "#quadrinho/" + series.id;
  let hasNewChapter = false;
  if (reading) {
    const known = knownChapters(series);
    // Históricos anteriores a este recurso recebem o catálogo atual como referência.
    if (known === null) rememberChapters(series);
    else hasNewChapter = newChapters(series).length > 0;
    const { entry, index } = resumeTarget(series);
    link.href = "#ler/" + entry.id + "/" + (index + 1);
  }
  $("comic-update").hidden = !hasNewChapter;
}

// A capa com spoiler só é revelada por escolha do leitor, salva neste navegador.
function coverHidden(book) {
  return book.spoilerCover && stored("estante-capa-revelada-" + book.id) !== "1";
}
const revealedCovers = new Set();
function protectCover(wrapper, book) {
  if (!coverHidden(book) || revealedCovers.has(book.id)) return wrapper;
  wrapper.classList.add("spoiler-covered");
  wrapper.dataset.spoilerCover = book.id;
  const image = wrapper.querySelector("img");
  image.setAttribute("aria-hidden", "true");
  image.tabIndex = -1;
  const imageLink = wrapper.querySelector("a");
  if (imageLink) imageLink.tabIndex = -1;
  const notice = node("div", "spoiler-notice");
  const eye = node("span", "spoiler-eye", "◉");
  eye.setAttribute("aria-hidden", "true");
  const button = node("button", "accent", "Se já leu o capítulo anterior, aperte aqui");
  button.type = "button";
  button.setAttribute("aria-label", "Se já leu o capítulo anterior, aperte aqui para revelar a capa do " + book.label);
  button.onclick = () => {
    revealedCovers.add(book.id);
    try { localStorage.setItem("estante-capa-revelada-" + book.id, "1"); } catch {}
    const focusTarget = imageLink || image;
    document.querySelectorAll("[data-spoiler-cover]").forEach(cover => {
      if (cover.dataset.spoilerCover !== book.id) return;
      cover.classList.remove("spoiler-covered");
      cover.querySelector(".spoiler-notice")?.remove();
      const coverImage = cover.querySelector("img");
      coverImage.removeAttribute("aria-hidden");
      coverImage.tabIndex = cover.classList.contains("spoiler-reader") ? 0 : -1;
      const coverLink = cover.querySelector("a");
      if (coverLink) coverLink.removeAttribute("tabindex");
      delete cover.dataset.spoilerCover;
    });
    if (activeBook?.id === book.id && pageIndex === 0) $("zoom").hidden = false;
    focusTarget.focus({ preventScroll: true });
  };
  notice.append(eye, node("strong", "", "Spoiler"), button);
  wrapper.append(notice);
  return wrapper;
}

// As imagens seguintes no modo contínuo carregam conforme se aproximam da tela.
function pageElement(page, index) {
  const asText = poetryText && activeBook.type === "poesia" && page.text;
  const element = page.image && !asText ? node("img", "comic-page") : node("article", "text-page", page.text);
  element.dataset.page = index;
  if (page.image && !asText) {
    element.loading = continuous ? "lazy" : "eager";
    element.decoding = "async";
    element.src = page.image;
    element.alt = page.alt || "Página " + (index + 1) + " de " + activeBook.title;
    element.draggable = false;
    // Um toque abre a página ampliada, inclusive na leitura contínua.
    const enlarge = () => openZoom(index);
    element.tabIndex = 0;
    element.setAttribute("aria-label", element.alt + ". Ampliar página");
    element.setAttribute("aria-haspopup", "dialog");
    element.addEventListener("click", enlarge);
    element.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enlarge();
      }
    });
    element.addEventListener("error", () => {
      if (element.isConnected) {
        const message = node("div", "status page-error");
        message.append(node("p", "", "Esta página não carregou. Confira sua conexão e tente novamente."));
        const retry = node("button", "outline", "Tentar novamente");
        retry.type = "button";
        retry.onclick = () => {
          // Uma nova URL evita reaproveitar uma resposta de erro em cache.
          const url = new URL(page.image, location.href);
          url.searchParams.set("retry", String(Date.now()));
          const replacement = pageElement({ ...page, image: url.href }, index);
          message.replaceWith(replacement);
          replacement.focus({ preventScroll: true });
        };
        message.append(retry);
        message.dataset.page = index;
        element.replaceWith(message);
      }
    }, { once: true });
  }
  if (index === 0 && coverHidden(activeBook) && !revealedCovers.has(activeBook.id)) {
    const wrapper = node("div", "spoiler-reader");
    wrapper.dataset.page = index;
    delete element.dataset.page;
    wrapper.append(element);
    return protectCover(wrapper, activeBook);
  }
  return element;
}

// Mostra a página escolhida, atualiza os botões e salva o ponto de leitura.
function drawPage(index, scroll = false) {
  if (!activeBook) return;
  pageIndex = Math.max(0, Math.min(activeBook.pages.length - 1, index));
  const page = activeBook.pages[pageIndex];
  const textVisible = poetryText && activeBook.type === "poesia" && Boolean(page.text);
  $("font-tools").hidden = !textVisible;
  $("poetry-format-note").textContent = poetryText && activeBook.type === "poesia" && !page.text
    ? "Esta página contém capa, sumário ou ilustração e é exibida no formato original." : "";
  const stage = $("reader-stage");
  if (continuous) {
    if (!stage.childElementCount) stage.replaceChildren(...activeBook.pages.map(pageElement));
    if (scroll) stage.children[pageIndex].scrollIntoView({ block: "start", behavior: "instant" });
  } else {
    stage.replaceChildren(pageElement(page, pageIndex));
    // Mantém apenas uma imagem antecipada, reutilizada pelo cache do navegador.
    const following = activeBook.pages[pageIndex + 1]?.image;
    if (following && nextImage?.getAttribute("src") !== following) {
      nextImage = new Image();
      nextImage.src = following;
    }
  }
  $("previous").disabled = pageIndex === 0;
  const lastPage = pageIndex === activeBook.pages.length - 1;
  const chapters = activeSeries?.chapters;
  const nextChapter = chapters?.[chapters.indexOf(activeBook) + 1];
  $("next").disabled = lastPage;
  $("next").hidden = Boolean(lastPage && nextChapter);
  const chapterLink = $("next-chapter");
  chapterLink.hidden = !$("next").hidden;
  if (!chapterLink.hidden) {
    chapterLink.textContent = "Ler " + nextChapter.label.toLowerCase() + " →";
    chapterLink.href = "#ler/" + nextChapter.id;
    if (document.activeElement === $("next")) chapterLink.focus();
  } else if (document.activeElement === chapterLink && !$("next").disabled) {
    $("next").focus();
  }
  $("zoom").hidden = !page.image || textVisible || (pageIndex === 0 && coverHidden(activeBook) && !revealedCovers.has(activeBook.id));
  $("jump").value = String(pageIndex);
  $("reader-status").textContent = page.label === "Capa" ? "Capa" :
    "Página " + (page.label ? page.label.replace(" / ", " de ") : (pageIndex + 1) + " de " + activeBook.pages.length);
  try {
    localStorage.setItem(storageKey(activeBook), String(pageIndex));
    if (activeSeries) localStorage.setItem("estante-capitulo-" + activeSeries.id, activeBook.id);
    if (lastPage) localStorage.setItem("estante-concluido-" + activeBook.id, "1");
  } catch {}
  if (scroll && !continuous) window.scrollTo({ top: 0, behavior: "instant" });
}

// Prepara o leitor e abre a página indicada no link ou a última página lida.
function openBook(book, requestedPage, series) {
  const enteringChapter = activeBook?.id !== book.id;
  activeBook = book;
  activeSeries = series;
  poetryText = book.type === "poesia" && stored("estante-poesia-formato") === "texto";
  $("poetry-tools").hidden = book.type !== "poesia";
  $("poetry-mode").textContent = poetryText ? "Ver página original" : "Ler em texto";
  $("poetry-mode").setAttribute("aria-pressed", String(poetryText));
  const size = stored("estante-poesia-tamanho");
  $("poetry-size").value = ["20", "24", "30"].includes(size) ? size : "20";
  $("reader-stage").style.setProperty("--poem-size", $("poetry-size").value + "px");
  if (series) rememberChapters(series);
  $("reading-theme").hidden = book.type !== "poesia";
  updateReadingTheme();
  continuous = book.type === "quadrinho" && stored("estante-modo-leitura") === "continuo";
  $("reading-mode").hidden = book.type !== "quadrinho";
  $("reading-mode").setAttribute("aria-pressed", String(continuous));
  $("reading-mode").textContent = continuous ? "Virar páginas" : "Leitura contínua";
  $("reader-stage").classList.toggle("continuous", continuous);
  $("reader-stage").replaceChildren();
  $("open-contents").hidden = !book.contents;
  $("reader-title").textContent = book.title;
  $("reader-type").textContent = categories[book.type];
  $("reader-back").href = series ? "#quadrinho/" + series.id : "#estante";
  $("reader-back").textContent = series ? "← Voltar aos capítulos" : "← Voltar à estante";
  $("reader-stage").classList.remove("zoomed");
  $("zoom").textContent = "Ampliar";
  $("jump").replaceChildren(...book.pages.map((page, index) => {
    const option = node("option", "", page.label || (index + 1) + " / " + book.pages.length);
    option.value = index;
    return option;
  }));
  const saved = savedPage(book) ?? 0;
  drawPage(requestedPage ? Number(requestedPage) - 1 : saved, true);
  $("reader-title").focus({ preventScroll: true });
  $("report-error").hidden = book.type !== "quadrinho";
  // Mostra ao entrar em um capítulo, sem repetir ao virar página ou usar um link interno.
  if (book.type === "quadrinho" && enteringChapter && stored("estante-ocultar-aviso-hq") !== "1") {
    $("hide-comic-notice").checked = false;
    $("comic-notice").showModal();
  }
}

// Monta a lista de capítulos. Cada capa aponta para o leitor daquele capítulo.
function openSeries(series) {
  $("series-title").textContent = series.title;
  const releases = newChapters(series);
  $("chapters").replaceChildren();
  const arcs = [...new Set(series.chapters.map(chapter => chapter.arc || "Capítulos"))];
  for (const arc of arcs) {
    const section = node("section", "arc-section");
    const heading = node("h3", "arc-title", arc);
    const grid = node("div", "chapters");
    section.append(heading, grid);
    $("chapters").append(section);
    grid.append(...series.chapters.filter(chapter => (chapter.arc || "Capítulos") === arc).map(chapter => {
    const link = node("article", "chapter");
    const chapterLink = node("a", "chapter-link");
    chapterLink.href = "#ler/" + chapter.id;
    const image = node("img");
    image.src = chapter.cover;
    image.alt = "";
    const cover = node("span", "featured-cover");
    const coverLink = node("a", "chapter-cover-link");
    coverLink.href = chapterLink.href;
    coverLink.setAttribute("aria-label", "Ler " + chapter.label);
    coverLink.append(image);
    cover.append(coverLink);
    protectCover(cover, chapter);
    if (releases.includes(chapter.id)) {
      const badge = node("span", "chapter-notification", "NEW CAP");
      badge.setAttribute("aria-label", "Novo capítulo disponível");
      cover.append(badge);
    }
    chapterLink.append(node("h4", "", chapter.label));
    if (chapter.name) chapterLink.append(node("p", "chapter-name", chapter.name));
    link.append(cover, chapterLink);
    const saved = savedPage(chapter);
    const completed = stored("estante-concluido-" + chapter.id) === "1" || saved === chapter.pages.length - 1;
    if (completed) {
      link.classList.add("chapter-completed");
      cover.append(node("span", "chapter-read", "✓ Lido"));
    }
    if (completed || saved !== null) {
      link.append(node("p", "chapter-progress", completed ? "Concluído" :
        saved === 0 ? "Em leitura · capa" : "Em leitura · página " + saved));
    }
    return link;
    }));
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  $("series-title").focus({ preventScroll: true });
}

// Lê a parte do endereço que vem depois de # e escolhe qual tela mostrar.
function route() {
  if ($("comic-notice").open) $("comic-notice").close();
  if ($("report-dialog").open) $("report-dialog").close();
  if ($("contents").open) $("contents").close();
  if ($("share-dialog").open) $("share-dialog").close();
  if ($("zoom-dialog").open) $("zoom-dialog").close();
  const hash = location.hash.slice(1);
  const bookRoute = hash.match(/^ler\/([a-z0-9-]+)(?:\/(\d+))?$/);
  const series = catalog.find(entry => entry.chapters &&
    (hash === "quadrinho/" + entry.id || hash === "ler/" + entry.id));
  // Mantém os links antigos com número de página funcionando no capítulo 1.
  const bookId = bookRoute?.[1] === "ultima-luz" && bookRoute[2] ? "ultima-luz-cap-1" : bookRoute?.[1];
  const parent = catalog.find(entry => entry.chapters?.some(chapter => chapter.id === bookId));
  const book = parent?.chapters.find(chapter => chapter.id === bookId) ||
    catalog.find(entry => entry.id === bookId && entry.pages?.length);
  const about = hash === "sobre" || hash === "publicar";
  const donations = hash === "apoie";
  $("home").hidden = Boolean(book || about || series || donations);
  $("donations").hidden = !donations;
  $("about").hidden = !about;
  $("series").hidden = !series;
  $("reader").hidden = !book;
  document.body.classList.toggle("reading-focus", Boolean(book && stored("estante-foco-leitura") === "1"));
  updateFocusButton();
  if (book) openBook(book, bookRoute[2], parent);
  else {
    activeBook = undefined;
    activeSeries = undefined;
    if (!series && !about && !donations) drawShelf();
    if (series) {
      openSeries(series);
    } else if (about) {
      window.scrollTo({ top: 0, behavior: "instant" });
      $("about-title").focus({ preventScroll: true });
    } else if (donations) {
      window.scrollTo({ top: 0, behavior: "instant" });
      $("donations-title").focus({ preventScroll: true });
      $("pix-status").textContent = "";
    } else if (hash === "estante") {
      $("estante").scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }
}

// Copia somente a chave Pix. O envio da contribuição é feito pelo próprio leitor no banco.
// Confirmar o aviso registra a escolha local, sem contas ou cadastro.
$("notice-form").onsubmit = () => {
  if ($("hide-comic-notice").checked) {
    try { localStorage.setItem("estante-ocultar-aviso-hq", "1"); } catch {}
  }
};

// Captura a página no momento do relato, incluindo capa e link exato da leitura.
$("report-error").onclick = () => {
  if (activeBook?.type !== "quadrinho") return;
  const page = activeBook.pages[pageIndex];
  const label = page.label === "Capa" ? "Capa" : "Página " + (page.label?.split(" / ")[0] || pageIndex + 1);
  const url = new URL(location.href);
  url.hash = "ler/" + activeBook.id + "/" + (pageIndex + 1);
  reportContext = { title: activeBook.title, label, url: url.href };
  $("report-context").textContent = reportContext.title + " · " + label;
  $("report-description").value = "";
  $("report-status").textContent = "";
  $("report-fallback").hidden = true;
  updateReportEmail();
  $("report-dialog").showModal();
  $("report-description").focus();
};

function reportMessage() {
  if (!reportContext) return { subject: "", body: "" };
  return {
    subject: "Erro na HQ — " + reportContext.title + " — " + reportContext.label,
    body: "Olá, Felipe!\n\nEncontrei um possível erro na HQ.\n\n" + reportContext.title + "\n" + reportContext.label + "\nLink: " + reportContext.url + "\n\nDescrição:\n" + ($("report-description").value.trim() || "Descreva aqui o que precisa ser corrigido.") + "\n\nObrigado!"
  };
}

function updateReportEmail() {
  const { subject, body } = reportMessage();
  $("report-email").href = "mailto:" + supportEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}
$("report-description").oninput = updateReportEmail;
$("copy-report").onclick = async () => {
  const { subject, body } = reportMessage();
  const text = "Para: " + supportEmail + "\nAssunto: " + subject + "\n\n" + body;
  try {
    await navigator.clipboard.writeText(text);
    $("report-status").textContent = "Relato copiado. Cole no seu e-mail e envie quando quiser.";
  } catch {
    $("report-fallback").hidden = false;
    $("report-copy-text").value = text;
    $("report-copy-text").focus();
    $("report-copy-text").select();
    $("report-status").textContent = "Use a opção Copiar do navegador para copiar o texto selecionado.";
  }
};

// Copia somente a chave Pix. A contribuição é feita pelo próprio leitor no banco.
$("copy-pix").onclick = async () => {
  const input = $("donation-pix");
  try {
    await navigator.clipboard.writeText(input.value);
    $("pix-status").textContent = "Chave Pix copiada. Obrigado pelo apoio!";
  } catch {
    input.focus();
    input.select();
    $("pix-status").textContent = "Selecione e copie a chave acima usando a opção Copiar do seu navegador.";
  }
};

// Ao clicar em um filtro, redesenha a estante com a categoria escolhida.
document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    drawShelf();
  });
});
// Liga os botões, o seletor e a ampliação às ações do leitor.
// O foco esconde o cabeçalho e mantém um atalho permanente para sair.
function updateFocusButton() {
  const focus = document.body.classList.contains("reading-focus");
  $("focus-reading").setAttribute("aria-pressed", String(focus));
  $("exit-focus").hidden = !focus;
}
function toggleFocus() {
  const focus = document.body.classList.toggle("reading-focus");
  try { localStorage.setItem("estante-foco-leitura", focus ? "1" : "0"); } catch {}
  updateFocusButton();
  (focus ? $("exit-focus") : $("focus-reading")).focus({ preventScroll: true });
}
$("focus-reading").onclick = toggleFocus;
$("exit-focus").onclick = toggleFocus;
$("poetry-mode").onclick = () => {
  poetryText = !poetryText;
  try { localStorage.setItem("estante-poesia-formato", poetryText ? "texto" : "original"); } catch {}
  $("poetry-mode").textContent = poetryText ? "Ver página original" : "Ler em texto";
  $("poetry-mode").setAttribute("aria-pressed", String(poetryText));
  drawPage(pageIndex);
};
$("poetry-size").onchange = event => {
  const value = event.target.value;
  $("reader-stage").style.setProperty("--poem-size", value + "px");
  try { localStorage.setItem("estante-poesia-tamanho", value); } catch {}
};
$("previous").onclick = () => drawPage(pageIndex - 1, true);
$("next").onclick = () => drawPage(pageIndex + 1, true);
$("jump").onchange = event => drawPage(Number(event.target.value), true);
// O painel ampliado permite rolar a imagem sem trocar a página por acidente.
function openZoom(index) {
  if (index === 0 && coverHidden(activeBook) && !revealedCovers.has(activeBook.id)) return;
  const page = activeBook?.pages[index];
  if (!page?.image) return;
  $("zoom-image").src = page.image;
  $("zoom-image").alt = page.alt || "Página " + (index + 1) + " de " + activeBook.title;
  $("zoom-level").value = "150";
  $("zoom-image").style.width = "150%";
  $("zoom-dialog").showModal();
  $("zoom-viewport").scrollTo(0, 0);
}
$("zoom").onclick = () => openZoom(pageIndex);
$("zoom-level").onchange = event => {
  $("zoom-image").style.width = event.target.value + "%";
};
// A preferência muda o fundo do leitor, preservando as cores originais das páginas.
function updateReadingTheme() {
  const light = stored("estante-fundo-leitura") === "claro";
  $("reader").classList.toggle("light-reading", activeBook?.type === "poesia" && light);
  $("reading-theme").setAttribute("aria-pressed", String(light));
  $("reading-theme").textContent = light ? "Fundo escuro" : "Fundo claro";
}
$("reading-theme").onclick = () => {
  const light = !$("reader").classList.contains("light-reading");
  try { localStorage.setItem("estante-fundo-leitura", light ? "claro" : "escuro"); } catch {}
  $("reader").classList.toggle("light-reading", light);
  $("reading-theme").setAttribute("aria-pressed", String(light));
  $("reading-theme").textContent = light ? "Fundo escuro" : "Fundo claro";
};
// Alterna o formato preservando a página atual e a preferência neste navegador.
$("reading-mode").onclick = () => {
  const current = pageIndex;
  continuous = !continuous;
  try { localStorage.setItem("estante-modo-leitura", continuous ? "continuo" : "paginas"); } catch {}
  $("reading-mode").setAttribute("aria-pressed", String(continuous));
  $("reading-mode").textContent = continuous ? "Virar páginas" : "Leitura contínua";
  $("reader-stage").classList.remove("zoomed");
  $("reader-stage").classList.toggle("continuous", continuous);
  $("reader-stage").replaceChildren();
  $("zoom").textContent = "Ampliar";
  drawPage(current, true);
};

// A posição da página na tela atualiza o progresso e o link compartilhado.
window.addEventListener("scroll", () => {
  if (!continuous || !activeBook || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (!continuous || !activeBook) return;
    const pages = [...$("reader-stage").children];
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const visible = atBottom ? pages.at(-1) : pages.find(page => page.getBoundingClientRect().bottom > window.innerHeight * .35);
    const index = Number(visible?.dataset.page);
    if (Number.isInteger(index) && index !== pageIndex) drawPage(index);
  });
}, { passive: true });
// Os links do sumário usam a numeração original do PDF.
const normalizeSearch = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
function drawContents() {
  const book = activeBook;
  const query = normalizeSearch($("contents-search").value);
  let matches = 0;
  $("contents-list").replaceChildren(...book.contents.map(({ title, entries }) => {
    entries = entries.filter(([, title]) => normalizeSearch(title).includes(query));
    if (!entries.length) return null;
    matches += entries.length;
    const group = node("details", "contents-group");
    group.open = Boolean(query) || entries.some(([page]) => page === pageIndex + 1);
    const list = node("ul");
    list.append(...entries.map(([page, title]) => {
      const item = node("li");
      const link = node("a");
      link.href = "#ler/" + book.id + "/" + page;
      link.append(node("span", "", title), node("span", "contents-page", String(page)));
      if (page === pageIndex + 1) link.setAttribute("aria-current", "page");
      link.onclick = () => $("contents").close();
      item.append(link);
      return item;
    }));
    group.append(node("summary", "", title), list);
    return group;
  }).filter(Boolean));
  $("contents-result").textContent = query ? (matches ? matches + (matches === 1 ? " resultado" : " resultados") : "Nenhum título encontrado. Tente outra palavra.") : "";
}
$("contents-search").oninput = drawContents;
$("open-contents").onclick = () => {
  $("contents-search").value = "";
  drawContents();
  $("contents").showModal();
  $("contents-search").focus();
};

// O endereço guarda a obra e a página, mesmo quando o leitor só usou as setas.
$("share-page").onclick = () => {
  if (!activeBook) return;
  const url = new URL(location.href);
  url.hash = "ler/" + activeBook.id + "/" + (pageIndex + 1);
  $("share-url").value = url.href;
  $("share-status").textContent = "";
  $("share-dialog").showModal();
  $("share-url").select();
};
$("copy-page").onclick = async () => {
  const input = $("share-url");
  try {
    await navigator.clipboard.writeText(input.value);
    $("share-status").textContent = "Link copiado.";
  } catch {
    input.focus();
    input.select();
    $("share-status").textContent = "Use a opção Copiar do seu navegador.";
  }
};

// As setas viram as páginas e Esc volta à estante ou aos capítulos.
document.addEventListener("keydown", event => {
  if (!activeBook || event.altKey || event.ctrlKey || event.metaKey || event.target.closest("select, input, textarea, dialog")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    drawPage(pageIndex + (event.key === "ArrowLeft" ? -1 : 1), true);
  }
  if (event.key === "Escape") {
    if (document.body.classList.contains("reading-focus")) toggleFocus();
    else location.hash = new URL($("reader-back").href).hash;
  }
});
// Compara a posição inicial e final do dedo para reconhecer um deslize horizontal.
$("reader-stage").addEventListener("touchstart", event => {
  touchStart = !continuous && event.touches.length === 1 && !$("reader-stage").classList.contains("zoomed") ? event.touches[0] : undefined;
}, { passive: true });
$("reader-stage").addEventListener("touchcancel", () => { touchStart = undefined; });
$("reader-stage").addEventListener("touchend", event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = undefined;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    drawPage(pageIndex + (dx < 0 ? 1 : -1), true);
    // O clique gerado ao terminar um deslize não deve abrir a ampliação.
    suppressPageClick = true;
    setTimeout(() => { suppressPageClick = false; }, 400);
  }
}, { passive: true });

let suppressPageClick = false;
$("reader-stage").addEventListener("click", event => {
  if (suppressPageClick) { event.preventDefault(); event.stopPropagation(); }
}, true);

// Monta a estante e acompanha os links de navegação do site.
window.addEventListener("hashchange", route);
route();
