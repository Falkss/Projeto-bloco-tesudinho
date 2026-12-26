export type ConstellationId =
  | 'polaris'
  | 'orion'
  | 'vega'
  | 'antares'
  | 'lyra';

export interface ConstellationMeta {
  id: ConstellationId;
  name: string;
  subtitle: string;
  color: string;
  glow: string;
}

export type CanvasItemType = 'sticky' | 'rect' | 'circle' | 'textbox' | 'image' | 'pdf';

export interface CanvasItem {
  id: string;
  type: CanvasItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  src?: string;
  color: string;
  zIndex: number;
}

export interface NoteNode {
  id: string;
  title: string;
  content: string;
  htmlContent?: string;
  items?: CanvasItem[];
  constellation: ConstellationId;
  tags: string[];
  links: string[];
  x?: number;
  y?: number;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConstellationEdge {
  source: string;
  target: string;
}
