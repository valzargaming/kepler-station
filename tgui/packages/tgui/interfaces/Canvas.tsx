import { type MouseEvent, useEffect, useRef } from 'react';
import { Box, Button } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const PX_PER_UNIT = 24;

type CanvasData = {
  grid?: string[][];
  name?: string | null;
  finalized?: BooleanLike;
};

type PaintCanvasProps = {
  value: string[][];
  dotsize?: number;
  disabled?: boolean;
  onCanvasClick: (x: number, y: number) => void;
};

const getImageSize = (value: string[][]): [number, number] => {
  const width = value.length;
  const height = width > 0 && Array.isArray(value[0]) ? value[0].length : 0;
  return [width, height];
};

const PaintCanvas = ({
  value,
  dotsize = PX_PER_UNIT,
  disabled = false,
  onCanvasClick,
}: PaintCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, height] = getImageSize(value);
  const canvasWidth = width * dotsize || 300;
  const canvasHeight = height * dotsize || 300;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const xSize = value.length;
    if (!xSize || !Array.isArray(value[0])) {
      return;
    }
    const ySize = value[0].length;
    if (!ySize) {
      return;
    }
    const xScale = canvas.width / xSize;
    const yScale = canvas.height / ySize;

    ctx.save();
    ctx.scale(xScale, yScale);
    for (let x = 0; x < xSize; x++) {
      const column = value[x];
      if (!Array.isArray(column)) {
        continue;
      }
      for (let y = 0; y < column.length; y++) {
        ctx.fillStyle = column[y];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }, [value, canvasWidth, canvasHeight]);

  const handleClick = (event: MouseEvent<HTMLCanvasElement>) => {
    if (disabled) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const xSize = value.length;
    if (!xSize || !Array.isArray(value[0])) {
      return;
    }
    const ySize = value[0].length;
    if (!ySize) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const rawX = Math.floor(((event.clientX - rect.left) / rect.width) * xSize);
    const rawY = Math.floor(((event.clientY - rect.top) / rect.height) * ySize);
    const x = Math.min(xSize, Math.max(1, rawX + 1));
    const y = Math.min(ySize, Math.max(1, rawY + 1));
    onCanvasClick(x, y);
  };

  return (
    <canvas
      ref={canvasRef}
      width={canvasWidth}
      height={canvasHeight}
      style={{
        imageRendering: 'pixelated',
        cursor: disabled ? 'default' : 'crosshair',
      }}
      onClick={handleClick}
    >
      Canvas failed to render.
    </canvas>
  );
};

export const Canvas = () => {
  const { act, data } = useBackend<CanvasData>();
  const grid = Array.isArray(data.grid) ? data.grid : [];
  const dotsize = PX_PER_UNIT;
  const [width, height] = getImageSize(grid);

  return (
    <Window
      width={Math.min(700, (width || 11) * dotsize + 72)}
      height={Math.min(700, (height || 11) * dotsize + 72)}
    >
      <Window.Content>
        <Box textAlign="center">
          <PaintCanvas
            value={grid}
            dotsize={dotsize}
            disabled={Boolean(data.finalized)}
            onCanvasClick={(x, y) => act('paint', { x, y })}
          />
          <Box>
            {!data.finalized && (
              <Button.Confirm onClick={() => act('finalize')}>
                Finalize
              </Button.Confirm>
            )}
            {data.name}
          </Box>
        </Box>
      </Window.Content>
    </Window>
  );
};
