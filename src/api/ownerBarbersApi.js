import { apiRequest, getApiBaseUrl, getToken } from './apiClient';

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.append(key, value);
    }
  });

  const text = query.toString();
  return text ? `?${text}` : '';
}

export async function getOwnerBarbers({ branchId, includeInactive = false } = {}) {
  return apiRequest(`/api/owner/barbers${buildQuery({ branchId, includeInactive })}`);
}

export async function getOwnerBranchesForBarbers() {
  return apiRequest('/api/owner/branches');
}

export async function createOwnerBarber(payload) {
  return apiRequest('/api/owner/barbers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateOwnerBarber({ barberId, payload }) {
  return apiRequest(`/api/owner/barbers/${barberId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateOwnerBarberStatus({ barberId, activo }) {
  return apiRequest(`/api/owner/barbers/${barberId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ activo }),
  });
}

export async function restoreOwnerBarber({ barberId, branchIds }) {
  return apiRequest(`/api/owner/barbers/${barberId}/restore`, {
    method: 'POST',
    body: JSON.stringify({ branchIds }),
  });
}

export async function uploadOwnerBarberPhoto({ barberId, file }) {
  const token = getToken();
  const formData = new FormData();

  formData.append('file', file);

  const response = await fetch(`${getApiBaseUrl()}/api/owner/barbers/${barberId}/photo`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      data?.details ||
      `Error HTTP ${response.status}`;

    throw new Error(message);
  }

  return data;
}

export async function deleteOwnerBarberPhoto(barberId) {
  return apiRequest(`/api/owner/barbers/${barberId}/photo`, {
    method: 'DELETE',
  });
}
export async function getOwnerBarberCompensation({ barberId, branchId }) {
  return apiRequest(
    `/api/owner/barbers/${barberId}/compensation${buildQuery({ branchId })}`
  );
}

export async function updateOwnerBarberCompensation({ barberId, branchId, payload }) {
  return apiRequest(
    `/api/owner/barbers/${barberId}/compensation${buildQuery({ branchId })}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}

export async function getOwnerProfessionalProfile() { return apiRequest('/api/owner/barbers/self-professional'); }
export async function updateOwnerProfessionalProfile(branchIds) { return apiRequest('/api/owner/barbers/self-professional', { method: 'PUT', body: JSON.stringify({ branchIds, allBranches: false }) }); }
export async function disableOwnerProfessionalProfile() { return apiRequest('/api/owner/barbers/self-professional', { method: 'DELETE' }); }

export async function getBarberServiceAssignment({ barberId, branchId }) { return apiRequest(`/api/owner/barbers/${barberId}/services${buildQuery({ branchId })}`); }
export async function updateBarberServiceAssignment({ barberId, branchId, serviceIds }) { return apiRequest(`/api/owner/barbers/${barberId}/services${buildQuery({ branchId })}`, { method: 'PUT', body: JSON.stringify({ serviceIds }) }); }
export async function resetBarberServiceAssignment({ barberId, branchId }) { return apiRequest(`/api/owner/barbers/${barberId}/services${buildQuery({ branchId })}`, { method: 'DELETE' }); }

export async function getBarberServiceCommissions({ barberId, branchId }) { return apiRequest(`/api/owner/barbers/${barberId}/service-commissions${buildQuery({ branchId })}`); }
export async function updateBarberServiceCommissions({ barberId, branchId, servicePercentages }) { return apiRequest(`/api/owner/barbers/${barberId}/service-commissions${buildQuery({ branchId })}`, { method: 'PUT', body: JSON.stringify({ servicePercentages }) }); }

export async function getOwnerBarberDeletionPreview(barberId) {
  return apiRequest(`/api/owner/barbers/${barberId}/deletion-preview`);
}

export async function deleteOwnerBarber({ barberId, reason }) {
  return apiRequest(`/api/owner/barbers/${barberId}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason }),
  });
}
