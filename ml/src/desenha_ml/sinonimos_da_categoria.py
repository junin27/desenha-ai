"""Sinônimos e traduções que dão a resposta de cada categoria (spec vazamento-da-palavra-secreta, D29).

Fonte da lista: o Python. `desenha_ml.contratos_sinonimos` grava `contratos/sinonimos_da_categoria.json`, e o
TypeScript (`app/src/domain/rodada/sinonimos-da-categoria.ts`) confere a mesma lista.

Fora da lista de propósito: "paiol" e "tulha" (depósitos que as charadas legítimas usam) e "mariposa"
(outro inseto em português).
"""

SINONIMOS_DA_CATEGORIA: dict[str, tuple[str, ...]] = {
    "vaca": (
        "bovina",
        "bovino",
        "vache",
        "mucca",
        "cow",
    ),
    "cavalo": (
        "égua",
        "corcel",
        "potro",
        "garanhão",
        "alazão",
        "pangaré",
        "equino",
        "caballo",
        "cavallo",
        "cheval",
        "horse",
    ),
    "porco": (
        "suíno",
        "leitão",
        "cerdo",
        "puerco",
        "cochon",
        "maiale",
        "pig",
    ),
    "gato": (
        "felino",
        "bichano",
        "chat",
        "gatto",
        "cat",
    ),
    "cachorro": (
        "cão",
        "cadela",
        "canino",
        "totó",
        "vira-lata",
        "perro",
        "cane",
        "chien",
        "dog",
    ),
    "passarinho": (
        "pássaro",
        "ave",
        "passarada",
        "pájaro",
        "uccello",
        "oiseau",
        "bird",
    ),
    "peixe": (
        "pescado",
        "pez",
        "pesce",
        "poisson",
        "fish",
    ),
    "cobra": (
        "serpente",
        "víbora",
        "serpiente",
        "serpent",
        "snake",
    ),
    "aranha": (
        "aracnídeo",
        "araña",
        "ragno",
        "araignée",
        "spider",
    ),
    "borboleta": (
        "farfalla",
        "papillon",
        "butterfly",
    ),
    "trator": (
        "tractor",
        "trattore",
        "tracteur",
    ),
    "caminhonete": (
        "picape",
        "camioneta",
        "caminhoneta",
        "pickup",
    ),
    "celeiro": (
        "granero",
        "granaio",
        "grange",
        "barn",
    ),
    "violão": (
        "chitarra",
        "guitare",
        "guitar",
        "violonista",
    ),
    "chapéu": (
        "sombrero",
        "cappello",
        "chapeau",
        "hat",
    ),
    "sol": (
        "solar",
        "ensolarado",
        "soleil",
        "sole",
        "sun",
    ),
    "lua": (
        "luar",
        "lunar",
        "luna",
        "lune",
        "moon",
    ),
    "nuvem": (
        "nublado",
        "nube",
        "nuvola",
        "nuage",
        "cloud",
    ),
    "raio": (
        "relâmpago",
        "corisco",
        "rayo",
        "fulmine",
        "éclair",
        "lightning",
    ),
    "árvore": (
        "árbol",
        "albero",
        "arbre",
        "tree",
    ),
    "flor": (
        "fiore",
        "fleur",
        "flower",
    ),
    "banana": ("banane",),
    "melancia": (
        "sandía",
        "anguria",
        "pastèque",
        "watermelon",
    ),
    "abacaxi": (
        "ananás",
        "ananas",
        "piña",
        "pineapple",
    ),
    "casa": (
        "lar",
        "moradia",
        "residência",
        "habitação",
        "maison",
        "house",
    ),
    "bicicleta": (
        "magrela",
        "bici",
        "bike",
        "bicicletta",
        "vélo",
        "bicycle",
    ),
    "avião": (
        "aeronave",
        "aeroplano",
        "avioneta",
        "jato",
        "jatinho",
        "avión",
        "avion",
        "airplane",
    ),
    "fogueira": (
        "fogaréu",
        "hoguera",
        "falò",
        "campfire",
    ),
    "xícara de café": (
        "chávena",
        "taza",
        "tazza",
        "tasse",
        "cup",
    ),
    "óculos": (
        "gafas",
        "occhiali",
        "lunettes",
        "glasses",
    ),
}


def sinonimos_de(categoria: str) -> tuple[str, ...]:
    return SINONIMOS_DA_CATEGORIA.get(categoria, ())
