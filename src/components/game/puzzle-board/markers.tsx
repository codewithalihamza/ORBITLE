import { useSelectionStore } from '@/store';
import { memo, useEffect, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { Board, CellPosition } from '@/game/types';
import { findHint } from '@/game/engine/board';
import { cellCenter, type GridLayout } from '@/game/engine/grid-layout';
const glyph = { energy: '', rainbow: '◎', nova: '✹', lightning: 'ϟ', galaxy: '✦' };
export const Markers = memo(function Markers({
  board,
  layout,
  busy,
  settling,
}: {
  board: Board;
  layout: GridLayout;
  busy: boolean;
  settling: boolean;
}) {
  const dragging = useSelectionStore((s) => s.connection.cells.length > 0);
  const [hint, show] = useState<CellPosition[]>([]);
  useEffect(() => {
    show([]);
    if (busy || dragging) return;
    const t = setTimeout(() => show(findHint(board)), 6500);
    return () => clearTimeout(t);
  }, [busy, board, dragging]);
  const d = layout.cellSize * 0.94;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {board.cells.flat().map((c) => {
        const mark = c.crystal
          ? '◆'
          : c.frozen
            ? '❄'
            : !settling && c.orb?.special
              ? glyph[c.orb.special]
              : '';
        const i = hint.findIndex((p) => p.row === c.row && p.col === c.col);
        if (!mark && !c.item && !c.layers && i < 0 && !c.obstacle) return null;
        const { x, y } = cellCenter(layout, c);
        return (
          <View
            key={c.row + '-' + c.col}
            style={{
              position: 'absolute',
              left: x - d / 2,
              top: y - d / 2,
              width: d,
              height: d,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: c.layers ? 8 : d / 2,
              borderWidth: i >= 0 ? 3 : c.layers ? c.layers * 2 : 0,
              borderColor: i >= 0 ? '#fff69c' : '#ec8aff',
              backgroundColor: c.frozen ? '#89eaff66' : undefined,
            }}
          >
            <Text
              style={{
                fontSize: d * 0.51,
                fontWeight: '900',
                color: c.obstacle ? '#ae94ff' : 'white',
                textShadowColor: '#160b4b',
                textShadowRadius: 5,
              }}
            >
              {mark || (c.obstacle ? '⬢' : '')}
            </Text>
            {c.item ? (
              <Text
                style={{
                  position: 'absolute',
                  right: -1,
                  top: -5,
                  fontSize: d * 0.47,
                  color: '#ffe054',
                  textShadowRadius: 4,
                  textShadowColor: 'black',
                }}
              >
                ★
              </Text>
            ) : null}
            {i >= 0 ? (
              <Text
                style={{
                  position: 'absolute',
                  bottom: -4,
                  left: 0,
                  color: '#211437',
                  fontWeight: '900',
                  backgroundColor: '#fff69c',
                  borderRadius: 7,
                  paddingHorizontal: 3,
                }}
              >
                {i + 1}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
});
