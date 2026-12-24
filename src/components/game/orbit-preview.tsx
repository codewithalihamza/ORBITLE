import { OrbitBoardCanvas } from '@/components/game/orbit-board';

type OrbitPreviewProps = {
  size: number;
};

export function OrbitPreview({ size }: OrbitPreviewProps) {
  return <OrbitBoardCanvas size={size} ringCount={3} />;
}
