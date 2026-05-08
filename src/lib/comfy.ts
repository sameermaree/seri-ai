const COMFY_BASE = 'http://localhost:3333/comfy';

export async function comfyStatus() {
  const res = await fetch(`${COMFY_BASE}/status`);

  if (!res.ok) {
    throw new Error('ComfyUI Offline');
  }

  return res.json();
}

export async function generateImage(workflow: any) {
  const res = await fetch(`${COMFY_BASE}/prompt`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: workflow,
    }),
  });

  if (!res.ok) {
    throw new Error('Image generation failed');
  }

  return res.json();
}

export async function getHistory(promptId: string) {
  const res = await fetch(
    `${COMFY_BASE}/history/${promptId}`
  );

  if (!res.ok) {
    throw new Error('History failed');
  }

  return res.json();
}

export function getImageUrl(
  filename: string,
  subfolder = '',
  type = 'output'
) {
  const params = new URLSearchParams({
    filename,
    subfolder,
    type,
  });

  return `${COMFY_BASE}/view?${params.toString()}`;
}