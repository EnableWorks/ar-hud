let model = null;

export async function loadModel() {
  model = await cocoSsd.load();
}

export async function detectObjects(video) {
  if (!model) return [];
  return await model.detect(video);
}
