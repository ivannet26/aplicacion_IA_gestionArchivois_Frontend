export interface AccessRequest {
  email: string
  full_name: string
  requested_at: string
  message: string | 'pending'
}

export interface AccessRequestResponse {
  message: string
}

export interface StatusResponse {
  has_request: boolean
  status: string
}

export interface ListAccessRequest {
  id_request: string
  user_id: string
  full_name: string
  email: string
  message: string
  created_at: string
}
