import React, { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Trash2,
} from 'lucide-react';
import type { CanvasItem } from '../../types/note';

interface FigmaCanvasLayerProps {
  items: CanvasItem[];
  selectedItemId: string | null;
  pointerMode: 'text' | 'select';
  onSelectItem: (id: string | null) => void;
  onChangeItems: (items: CanvasItem[]) => void;
}

const ITEM_COLORS = [
  { name: 'Âmbar', value: '#FDE68A' },
  { name: 'Azul', value: '#BFDBFE' },
  { name: 'Roxo', value: '#DDD6FE' },
  { name: 'Verde', value: '#BBF7D0' },
  { name: 'Rosa', value: '#FBCFE8' },
  { name: 'Cinza', value: '#E2E8F0' },
];

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

export const FigmaCanvasLayer: React.FC<FigmaCanvasLayerProps> = ({
  items,
  selectedItemId,
  pointerMode,
  onSelectItem,
  onChangeItems,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const dragState = useRef<{
    type: 'move' | 'resize';
    id: string;
    corner?: ResizeCorner;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const updateItem = (id: string, patch: Partial<CanvasItem>) => {
    onChangeItems(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handlePointerDownItem = (
    e: React.PointerEvent,
    item: CanvasItem
  ) => {
    e.stopPropagation();
    onSelectItem(item.id);
    if (editingId === item.id) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      type: 'move',
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
    };
  };

  const handlePointerDownResize = (
    e: React.PointerEvent,
    item: CanvasItem,
    corner: ResizeCorner
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      type: 'resize',
      id: item.id,
      corner,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const st = dragState.current;
    if (!st) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.type === 'move') {
      updateItem(st.id, {
        x: Math.max(0, Math.round(st.origX + dx)),
        y: Math.max(0, Math.round(st.origY + dy)),
      });
    } else if (st.type === 'resize' && st.corner) {
      let x = st.origX;
      let y = st.origY;
      let width = st.origW;
      let height = st.origH;

      if (st.corner.includes('e')) {
        width = Math.max(80, Math.round(st.origW + dx));
      }
      if (st.corner.includes('s')) {
        height = Math.max(50, Math.round(st.origH + dy));
      }
      if (st.corner.includes('w')) {
        const nextW = Math.max(80, Math.round(st.origW - dx));
        x = Math.round(st.origX + (st.origW - nextW));
        width = nextW;
      }
      if (st.corner.includes('n')) {
        const nextH = Math.max(50, Math.round(st.origH - dy));
        y = Math.round(st.origY + (st.origH - nextH));
        height = nextH;
      }

      updateItem(st.id, { x, y, width, height });
    }
  };

  const handlePointerUp = () => {
    dragState.current = null;
  };

  const duplicateItem = (item: CanvasItem) => {
    const maxZ = items.reduce((m, i) => Math.max(m, i.zIndex), 1);
    const copy: CanvasItem = {
      ...item,
      id: `item-${Date.now().toString(36)}`,
      x: item.x + 24,
      y: item.y + 24,
      zIndex: maxZ + 1,
    };
    onChangeItems([...items, copy]);
    onSelectItem(copy.id);
  };

  const deleteItem = (id: string) => {
    onChangeItems(items.filter((i) => i.id !== id));
    if (selectedItemId === id) onSelectItem(null);
  };

  const bringToFront = (id: string) => {
    const maxZ = items.reduce((m, i) => Math.max(m, i.zIndex), 1);
    updateItem(id, { zIndex: maxZ + 1 });
  };

  const sendToBack = (id: string) => {
    const minZ = items.reduce((m, i) => Math.min(m, i.zIndex), 1);
    updateItem(id, { zIndex: minZ - 1 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: pointerMode === 'select' ? 'auto' : 'none',
        zIndex: 15,
      }}
      onClick={() => {
        if (pointerMode === 'select') {
          onSelectItem(null);
          setEditingId(null);
        }
      }}
    >
      {items.map((item) => {
        const isSelected = selectedItemId === item.id;
        const isEditing = editingId === item.id;
        const isCircle = item.type === 'circle';
        const isSticky = item.type === 'sticky';
        const isTextbox = item.type === 'textbox';

        return (
          <div
            key={item.id}
            onPointerDown={(e) => handlePointerDownItem(e, item)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (item.type !== 'image' && item.type !== 'pdf') {
                setEditingId(item.id);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              left: item.x,
              top: item.y,
              width: item.width,
              height: item.height,
              zIndex: item.zIndex,
              pointerEvents: 'auto',
              cursor: isEditing ? 'text' : 'move',
              borderRadius: isCircle ? '50%' : isSticky ? 14 : 12,
              background:
                item.type === 'image' || item.type === 'pdf'
                  ? 'transparent'
                  : isTextbox
                    ? 'transparent'
                    : item.color,
              border: isTextbox
                ? isSelected
                  ? 'none'
                  : '1px dashed var(--glass-border-strong)'
                : isSticky
                  ? '1px solid rgba(15, 23, 42, 0.1)'
                  : item.type === 'image' || item.type === 'pdf'
                    ? 'none'
                    : '1px solid rgba(15, 23, 42, 0.14)',
              boxShadow: isSticky
                ? '0 14px 28px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.08)'
                : isTextbox
                  ? 'none'
                  : '0 8px 24px rgba(0, 0, 0, 0.12)',
              display: 'flex',
              alignItems: isCircle ? 'center' : 'stretch',
              justifyContent: isCircle ? 'center' : 'stretch',
              padding: item.type === 'image' || item.type === 'pdf' ? 0 : isSticky ? 14 : 12,
              outline: isSelected ? '2px solid #0A84FF' : 'none',
              outlineOffset: 1,
            }}
          >
            {/* Floating Figma Inspector above selected item */}
            {isSelected && (
              <div
                className="apple-glass-elevated"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 10px)',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  zIndex: 50,
                }}
              >
                {item.type !== 'image' && item.type !== 'pdf' && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {ITEM_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          title={c.name}
                          onClick={() => updateItem(item.id, { color: c.value })}
                          style={{
                            width: 15,
                            height: 15,
                            borderRadius: '50%',
                            background: c.value,
                            border:
                              item.color === c.value
                                ? '2px solid #0A84FF'
                                : '1px solid rgba(0,0,0,0.2)',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>
                    <div
                      style={{
                        width: 1,
                        height: 14,
                        background: 'var(--divider)',
                        margin: '0 2px',
                      }}
                    />
                  </>
                )}

                <button
                  type="button"
                  className="apple-icon-btn"
                  style={{ width: 26, height: 26 }}
                  title="Trazer para frente"
                  onClick={() => bringToFront(item.id)}
                >
                  <ArrowUpToLine size={13} />
                </button>
                <button
                  type="button"
                  className="apple-icon-btn"
                  style={{ width: 26, height: 26 }}
                  title="Enviar para trás"
                  onClick={() => sendToBack(item.id)}
                >
                  <ArrowDownToLine size={13} />
                </button>
                <button
                  type="button"
                  className="apple-icon-btn"
                  style={{ width: 26, height: 26 }}
                  title="Duplicar"
                  onClick={() => duplicateItem(item)}
                >
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  className="apple-icon-btn"
                  style={{ width: 26, height: 26, color: '#EF4444' }}
                  title="Excluir item"
                  onClick={() => deleteItem(item.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}

            {/* Item Content */}
            {item.type === 'pdf' && item.src ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid var(--glass-border)',
                  background: '#1e1e24',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    padding: '6px 10px',
                    fontSize: 11.5,
                    fontWeight: 500,
                    color: '#f4f4f5',
                    background: 'rgba(0,0,0,0.45)',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.text || 'Documento PDF'}
                </div>
                <iframe
                  src={item.src}
                  title={item.text || 'PDF'}
                  style={{
                    width: '100%',
                    flex: 1,
                    border: 'none',
                    pointerEvents: isSelected ? 'none' : 'auto',
                  }}
                />
              </div>
            ) : item.type === 'image' && item.src ? (
              <img
                src={item.src}
                alt="Item"
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: 12,
                  pointerEvents: 'none',
                }}
              />
            ) : isEditing ? (
              <textarea
                autoFocus
                value={item.text ?? ''}
                onChange={(e) => updateItem(item.id, { text: e.target.value })}
                onBlur={() => setEditingId(null)}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  height: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  resize: 'none',
                  fontFamily: 'var(--font-sans)',
                  fontSize: isSticky ? 14 : 14.5,
                  fontWeight: isTextbox ? 500 : 400,
                  lineHeight: 1.45,
                  textAlign: isCircle ? 'center' : 'left',
                  color: isTextbox ? 'var(--text-primary)' : '#1E293B',
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  fontFamily: 'var(--font-sans)',
                  fontSize: isSticky ? 14 : 14.5,
                  fontWeight: isTextbox ? 500 : 400,
                  lineHeight: 1.45,
                  textAlign: isCircle ? 'center' : 'left',
                  display: 'flex',
                  alignItems: isCircle ? 'center' : 'flex-start',
                  justifyContent: isCircle ? 'center' : 'flex-start',
                  color: isTextbox ? 'var(--text-primary)' : '#1E293B',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {item.text || 'Duplo clique para editar'}
              </div>
            )}

            {/* 4 Figma Corner Resize Handles + Size Pill */}
            {isSelected && (
              <>
                {(['nw', 'ne', 'sw', 'se'] as ResizeCorner[]).map((corner) => (
                  <div
                    key={corner}
                    onPointerDown={(e) => handlePointerDownResize(e, item, corner)}
                    style={{
                      position: 'absolute',
                      width: 9,
                      height: 9,
                      background: '#FFFFFF',
                      border: '2px solid #0A84FF',
                      borderRadius: 2,
                      top: corner.includes('n') ? -5 : undefined,
                      bottom: corner.includes('s') ? -5 : undefined,
                      left: corner.includes('w') ? -5 : undefined,
                      right: corner.includes('e') ? -5 : undefined,
                      cursor:
                        corner === 'nw' || corner === 'se'
                          ? 'nwse-resize'
                          : 'nesw-resize',
                    }}
                  />
                ))}
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    padding: '2px 7px',
                    borderRadius: 6,
                    background: '#0A84FF',
                    color: '#FFFFFF',
                    fontSize: 10.5,
                    fontFamily: 'var(--font-mono)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  {item.width} × {item.height}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
