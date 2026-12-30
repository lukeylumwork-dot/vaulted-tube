import { Face, facingScore } from "@/lib/frameScore";

export type FaceFinder = (picture: HTMLCanvasElement) => Promise<Face[]>;

let loading: Promise<FaceFinder> | undefined;

const average = (points: { x: number; y: number }[]) => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

const load = async (): Promise<FaceFinder> => {
  const faceApi = await import("@vladmandic/face-api");
  // The models are served by this site (public/face-finder), so pictures never leave the browser.
  const models = `${import.meta.env.BASE_URL}face-finder`;
  await Promise.all([
    faceApi.nets.tinyFaceDetector.loadFromUri(models),
    faceApi.nets.faceLandmark68TinyNet.loadFromUri(models),
  ]);
  const options = new faceApi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 });

  return async (picture) => {
    const found = await faceApi.detectAllFaces(picture, options).withFaceLandmarks(true);
    return found.map(({ detection, landmarks }) => ({
      x: detection.relativeBox.x,
      y: detection.relativeBox.y,
      width: detection.relativeBox.width,
      height: detection.relativeBox.height,
      facing: facingScore(average(landmarks.getLeftEye()), average(landmarks.getRightEye()), landmarks.getNose()[3]),
    }));
  };
};

/** Loads the face finder the first time it is needed. It is too big to load with every page. */
export const loadFaceFinder = () => {
  loading ??= load().catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
};
