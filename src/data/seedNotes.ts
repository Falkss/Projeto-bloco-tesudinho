import type { ConstellationId, ConstellationMeta, NoteNode } from '../types/note';

export const CONSTELLATIONS: Record<ConstellationId, ConstellationMeta> = {
  polaris: {
    id: 'polaris',
    name: 'Geral',
    subtitle: 'Núcleo & Início',
    color: '#F8FAFC',
    glow: 'rgba(226, 232, 240, 0.75)',
  },
  orion: {
    id: 'orion',
    name: 'Projetos',
    subtitle: 'Projetos & Builds',
    color: '#60A5FA',
    glow: 'rgba(96, 165, 250, 0.75)',
  },
  vega: {
    id: 'vega',
    name: 'Notas',
    subtitle: 'Conhecimento & Estudos',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.75)',
  },
  lyra: {
    id: 'lyra',
    name: 'Ideias',
    subtitle: 'Ideias & Design',
    color: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.75)',
  },
  antares: {
    id: 'antares',
    name: 'Pessoal',
    subtitle: 'Diário & Metas',
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.75)',
  },
};

export const CONSTELLATION_LIST = Object.values(CONSTELLATIONS);

const now = new Date().toISOString();

export const SEED_NOTES: NoteNode[] = [
  {
    id: 'index',
    title: 'Bem-vindo',
    content: `# Bem-vindo ao seu Bloco de Notas\n\nAqui suas notas aparecem como pontos conectados em um mapa.\n\n### Como funciona\n- **Clique** em qualquer ponto para abrir e editar em tela cheia\n- **Duplo clique** no fundo vazio (ou clique em **Novo arquivo**) para criar uma nota\n- **Arraste** os pontos para organizar seu mapa\n- **⌘K / Ctrl+K** para buscar qualquer arquivo rapidamente`,
    constellation: 'polaris',
    tags: ['início'],
    links: [],
    x: 0,
    y: 0,
    createdAt: now,
    updatedAt: now,
  },
];
