/**
 * Apelido escolhido de duas listas fechadas (spec pontuacao-e-placar, 13º ciclo, decisão D22): o visitante não
 * digita texto, então nenhum disfarce chega ao placar nem à fala do Zé. A lista é pura: quem sorteia recebe um
 * sorteio injetado (`() => número entre 0 e 1`), para o domínio não depender de `Math.random`.
 */
export interface SubstantivoDaRoca {
  readonly nome: string;
  readonly genero: "masculino" | "feminino";
}

export interface QualificativoDaRoca {
  readonly masculino: string;
  readonly feminino: string;
}

/**
 * Nomes com até 7 letras: com um qualificativo de até 8 letras e o espaço, o apelido fica em 16 caracteres,
 * o limite do campo de apelido de sempre (spec pontuacao-e-placar, "Apelido de 1 a 16 letras").
 */
export const SUBSTANTIVOS_DA_ROCA: readonly SubstantivoDaRoca[] = [
  { nome: "Tatu", genero: "masculino" },
  { nome: "Jabuti", genero: "masculino" },
  { nome: "Cabrito", genero: "masculino" },
  { nome: "Bode", genero: "masculino" },
  { nome: "Sabiá", genero: "masculino" },
  { nome: "Pequi", genero: "masculino" },
  { nome: "Guará", genero: "masculino" },
  { nome: "Tucano", genero: "masculino" },
  { nome: "Teiú", genero: "masculino" },
  { nome: "Monjolo", genero: "masculino" },
  { nome: "Seriema", genero: "feminino" },
  { nome: "Coruja", genero: "feminino" },
  { nome: "Lebre", genero: "feminino" },
  { nome: "Galinha", genero: "feminino" },
  { nome: "Pamonha", genero: "feminino" },
  { nome: "Canjica", genero: "feminino" },
  { nome: "Jaca", genero: "feminino" },
  { nome: "Goiaba", genero: "feminino" },
];

export const QUALIFICATIVOS_DA_ROCA: readonly QualificativoDaRoca[] = [
  { masculino: "Ligeiro", feminino: "Ligeira" },
  { masculino: "Sabido", feminino: "Sabida" },
  { masculino: "Arteiro", feminino: "Arteira" },
  { masculino: "Faceiro", feminino: "Faceira" },
  { masculino: "Curioso", feminino: "Curiosa" },
  { masculino: "Teimoso", feminino: "Teimosa" },
  { masculino: "Cismado", feminino: "Cismada" },
  { masculino: "Esperto", feminino: "Esperta" },
  { masculino: "Danado", feminino: "Danada" },
  { masculino: "Atento", feminino: "Atenta" },
];

/** Uma combinação: o substantivo e o qualificativo que concorda com o gênero dele ("Seriema Ligeira"). */
function combinar(substantivo: SubstantivoDaRoca, qualificativo: QualificativoDaRoca): string {
  const forma = substantivo.genero === "masculino" ? qualificativo.masculino : qualificativo.feminino;
  return `${substantivo.nome} ${forma}`;
}

function criarTodosOsApelidos(): readonly string[] {
  return SUBSTANTIVOS_DA_ROCA.flatMap((substantivo) =>
    QUALIFICATIVOS_DA_ROCA.map((qualificativo) => combinar(substantivo, qualificativo)),
  );
}

const TODOS_OS_APELIDOS: readonly string[] = criarTodosOsApelidos();
const CONJUNTO_DOS_APELIDOS: ReadonlySet<string> = new Set(TODOS_OS_APELIDOS);

/** Todas as combinações das duas listas (o total é o produto das listas). */
export function todosOsApelidos(): readonly string[] {
  return TODOS_OS_APELIDOS;
}

/** Diz se o nome é exatamente uma combinação das listas; texto livre, mesmo parecido, é recusado. */
export function apelidoDaLista(nome: string): boolean {
  return CONJUNTO_DOS_APELIDOS.has(nome);
}

/**
 * Sorteia até `quantidade` apelidos distintos. `sorteio` devolve um número entre 0 (incluso) e 1 (excluso); o
 * índice é limitado ao fim da lista, para um sorteio que devolva 1 por arredondamento não passar do último.
 */
export function sortearApelidos(quantidade: number, sorteio: () => number): string[] {
  const restantes = [...TODOS_OS_APELIDOS];
  const escolhidos: string[] = [];
  while (escolhidos.length < quantidade && restantes.length > 0) {
    const indice = Math.min(Math.floor(sorteio() * restantes.length), restantes.length - 1);
    escolhidos.push(...restantes.splice(indice, 1));
  }
  return escolhidos;
}
