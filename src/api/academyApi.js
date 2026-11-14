import { academyVideoValidation } from '../utils/academyVideoValidation';
import { apiRequest } from './apiClient';
import { uploadAcademyChunks } from './academyChunkUpload';
export const getAcademyCatalog = () => apiRequest('/api/academy?platform=web');
export const getAcademyAdmin = () => apiRequest('/api/super-admin/academy');
export const saveAcademyDraft = (id, draft) => apiRequest(`/api/super-admin/academy${id ? `/${encodeURIComponent(id)}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(draft) });
export const publishAcademyLesson = (id, version, published) => apiRequest(`/api/super-admin/academy/${encodeURIComponent(id)}/${published ? 'publish' : 'unpublish'}`, { method: 'POST', body: JSON.stringify({ version }) });
export async function uploadAcademyVideo(id, version, file, onProgress, platform = 'web') {
  const validation = academyVideoValidation(file);
  if (validation) throw new Error(validation);
  const path = '/api/super-admin/academy/' + encodeURIComponent(id) + '/video';
  const ticket = await apiRequest(path + '/prepare', { method: 'POST', body: JSON.stringify({ version, platform }) });
  await uploadAcademyChunks(ticket, file, onProgress);
  const body = JSON.stringify({ version, platform, publicId: ticket.params.public_id, timestamp: ticket.params.timestamp, signature: ticket.signature });
  // Confirmation is idempotent: retry a lost response without sending the video again.
  for (let attempt = 0; ; attempt++) {
    try { return await apiRequest(path + '/complete', { method: 'POST', body }); }
    catch (error) {
      if (attempt >= 2) throw new Error('El video se envió a Cloudinary, pero no pudimos confirmar el borrador. Recarga la lección antes de volver a subirlo. ' + error.message);
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}
