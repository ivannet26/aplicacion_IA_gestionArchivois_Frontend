

// Servicio para gestionar el acceso y aprobación de usuarios

import type { AccessRequest, AccessRequestResponse, StatusResponse,ListAccessRequest } from '@renderer/types/access.types'
import { apiRequest } from '@renderer/services/apiClient'



export async function submitAccessRequest(request: AccessRequest): Promise<AccessRequestResponse> {
    return apiRequest<AccessRequestResponse>('/access/save', {
        method: 'POST',
        body: JSON.stringify(request),
    })   
    
}

export async function statusRequest(): Promise <StatusResponse> {
    return apiRequest<StatusResponse>('/access/status', {
        method: 'GET',

    })
}

export async function getAccessRequest(): Promise <ListAccessRequest[]> {
    return apiRequest<ListAccessRequest[]>('/access/access_requests',{
        method: 'GET'
    })
}

export async function approveAccessRequest(requestId: string): Promise<AccessRequestResponse> {
    return apiRequest<AccessRequestResponse>(`/access/access_requests/${encodeURIComponent(requestId)}/approve`, {
        method: 'POST'
    })
}

export async function rejectAccessRequest(requestId: string, reason: string): Promise<AccessRequestResponse> {
    return apiRequest<AccessRequestResponse>(`/access/access_requests/${encodeURIComponent(requestId)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
    })
}
