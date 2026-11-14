const CHUNK_BYTES = 6 * 1024 * 1024;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Each retry uses the same upload ID and byte range, so completed chunks are kept.
export async function uploadAcademyChunks(ticket, file, onProgress, { xhrFactory = () => new XMLHttpRequest(), delay = pause } = {}) {
  const uploadId = crypto.randomUUID();
  for (let start = 0; start < file.size; start += CHUNK_BYTES) {
    const end = Math.min(start + CHUNK_BYTES, file.size);
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await new Promise((resolve, reject) => {
          const xhr = xhrFactory();
          const fail = (message, retryable) => reject(Object.assign(new Error(message), { retryable }));
          xhr.open('POST', ticket.url);
          xhr.timeout = 180000;
          xhr.setRequestHeader('X-Unique-Upload-Id', uploadId);
          xhr.setRequestHeader('Content-Range', 'bytes ' + start + '-' + (end - 1) + '/' + file.size);
          xhr.upload.onprogress = event => {
            if (event.lengthComputable) onProgress(Math.min(99, Math.floor((start + (end - start) * event.loaded / event.total) / file.size * 100)));
          };
          xhr.onload = () => {
            let data;
            try { data = JSON.parse(xhr.responseText); } catch { fail('Cloudinary no confirmó el bloque del video.', xhr.status >= 500); return; }
            if (xhr.status >= 200 && xhr.status < 300) resolve(data);
            else fail(data?.error?.message || 'No se pudo enviar un bloque del video.', [408, 429].includes(xhr.status) || xhr.status >= 500);
          };
          xhr.onerror = () => fail('Se interrumpió la conexión durante un bloque del video.', true);
          xhr.ontimeout = () => fail('Un bloque del video superó el tiempo de espera.', true);
          xhr.onabort = () => fail('La carga del video fue cancelada.', false);
          const body = new FormData();
          for (const [key, value] of Object.entries(ticket.params)) body.append(key, String(value));
          body.append('api_key', ticket.apiKey); body.append('signature', ticket.signature);
          body.append('file', file.slice(start, end), file.name);
          xhr.send(body);
        });
        if (end === file.size && (result.done === false || result.public_id !== ticket.params.public_id)) throw new Error('Cloudinary no confirmó el video completo. Revisa la lección antes de volver a subirlo.');
        onProgress(Math.min(99, Math.floor(end / file.size * 100)));
        break;
      } catch (error) {
        if (!error.retryable || attempt >= 2) throw error;
        await delay(1000 * (attempt + 1));
      }
    }
  }
  onProgress(100);
}
