// A deterministic 8x8 pixel face generated from the player's UUID. Real skins
// would need a request to Mojang's servers, so everything is drawn locally.

const SKIN = ['#f0c8a0', '#d9a57a', '#b97a56', '#8d5a3b', '#63402a', '#f5d6b8'];
const HAIR = ['#2b1d0e', '#4a2f17', '#6b4423', '#a0702c', '#d8b04a', '#1a1a1a', '#7a2e1d', '#5b5b5b'];
const EYES = ['#3b5dc9', '#3f8f3f', '#5a3a1e', '#2a7a8a', '#6a3fa0'];

function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, ((n >> shift) & 0xff) + amount));
  return `rgb(${channel(16)} ${channel(8)} ${channel(0)})`;
}

function buildFace(uuid: string): string[][] {
  const h = hash(uuid);
  const skin = SKIN[h % SKIN.length];
  const hair = HAIR[(h >>> 4) % HAIR.length];
  const eye = EYES[(h >>> 8) % EYES.length];
  const fringe = (h >>> 12) % 3;
  const beard = (h >>> 14) % 4 === 0;

  const px: string[][] = Array.from({ length: 8 }, () => Array<string>(8).fill(skin));
  for (let x = 0; x < 8; x++) {
    px[0][x] = hair;
    px[1][x] = shade(hair, x % 3 === 0 ? 18 : 0);
  }
  if (fringe > 0) {
    px[2][0] = hair;
    px[2][7] = hair;
  }
  if (fringe > 1) {
    px[2][1] = hair;
    px[3][0] = hair;
    px[3][7] = hair;
  }
  px[4][1] = '#ffffff';
  px[4][2] = eye;
  px[4][5] = eye;
  px[4][6] = '#ffffff';
  px[5][3] = shade(skin, -40);
  px[5][4] = shade(skin, -40);
  for (let x = 2; x < 6; x++) px[6][x] = shade(skin, -70);
  if (beard) {
    for (let x = 1; x < 7; x++) px[7][x] = hair;
    px[6][1] = hair;
    px[6][6] = hair;
  }
  return px;
}

export default function PlayerHead({
  uuid,
  size = 24,
  transitionName,
}: {
  uuid: string;
  size?: number;
  transitionName?: string;
}) {
  const face = buildFace(uuid);
  return (
    <svg
      data-head={uuid}
      style={{ viewTransitionName: transitionName }}
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      {face.flatMap((row, y) =>
        row.map((fill, x) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />),
      )}
    </svg>
  );
}
