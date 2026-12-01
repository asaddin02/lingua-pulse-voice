let files;
export async function openContent() {
  const response = await fetch('./curriculum.json');
  if (!response.ok) throw new Error('Materi tidak dapat dimuat.');
  files = await response.json();
}
export const readContentFile = name => files[name] ?? null;
export const countStageFiles = () => Object.keys(files).filter(key => /^stages\/\d{4}\.json$/.test(key)).length;
