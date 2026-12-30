/** Brightness values from 0 to 255, one per pixel. */
export interface GreyImage { data: Uint8ClampedArray; width: number; height: number }

/** Position and size as fractions of the picture. */
export interface Box { x: number; y: number; width: number; height: number }

export interface Face extends Box {
  /** 1 when turned straight to the camera, 0 in profile. */
  facing: number;
}

const measure = ({ data, width, height }: GreyImage, box: Box = { x: 0, y: 0, width: 1, height: 1 }) => {
  const left = Math.max(1, Math.floor(box.x * width));
  const top = Math.max(1, Math.floor(box.y * height));
  const right = Math.min(width - 1, Math.ceil((box.x + box.width) * width));
  const bottom = Math.min(height - 1, Math.ceil((box.y + box.height) * height));

  let count = 0, sum = 0, squares = 0, edges = 0, edgeSquares = 0;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = y * width + x;
      const value = data[i];
      // How much a pixel differs from its neighbours. Blurred pictures have little of it.
      const edge = 4 * value - data[i - 1] - data[i + 1] - data[i - width] - data[i + width];
      count++;
      sum += value;
      squares += value * value;
      edges += edge;
      edgeSquares += edge * edge;
    }
  }
  if (!count) return { brightness: 0, contrast: 0, sharpness: 0 };
  const brightness = sum / count;
  return {
    brightness,
    contrast: Math.sqrt(Math.max(0, squares / count - brightness ** 2)),
    sharpness: edgeSquares / count - (edges / count) ** 2,
  };
};

// Squeezes sharpness into 0 to 1, so it can be weighed against the other scores.
const sharpnessScore = (sharpness: number) => sharpness / (sharpness + 200);

const MIN_FACE_AREA = 0.015;
const CLOSE_UP_AREA = 0.2;

/**
 * How well a frame works as a thumbnail; higher is better. A well-lit face always
 * beats a frame without one, and any well-lit frame beats a dark or blank one.
 */
export const scoreFrame = (image: GreyImage, faces: Face[] = []) => {
  const { brightness, contrast, sharpness } = measure(image);
  const isWellLit = brightness > 35 && brightness < 225 && contrast > 12;
  if (!isWellLit) return sharpnessScore(sharpness);

  const area = (face: Face) => face.width * face.height;
  const face = faces.filter((f) => area(f) >= MIN_FACE_AREA).sort((a, b) => area(b) - area(a))[0];
  if (!face) return 10 + sharpnessScore(sharpness);

  const size = Math.sqrt(Math.min(1, area(face) / CLOSE_UP_AREA));
  return 20 + face.facing * size * (0.4 + 0.6 * sharpnessScore(measure(image, face).sharpness));
};

interface Point { x: number; y: number }

/** Compares the nose with the middle of the eyes. Works for tilted heads too. */
export const facingScore = (leftEye: Point, rightEye: Point, nose: Point) => {
  const dx = rightEye.x - leftEye.x;
  const dy = rightEye.y - leftEye.y;
  const eyeDistanceSquared = dx * dx + dy * dy;
  if (!eyeDistanceSquared) return 0;
  const middle = { x: (leftEye.x + rightEye.x) / 2, y: (leftEye.y + rightEye.y) / 2 };
  const offset = ((nose.x - middle.x) * dx + (nose.y - middle.y) * dy) / eyeDistanceSquared;
  return Math.max(0, 1 - Math.abs(offset) * 2);
};
