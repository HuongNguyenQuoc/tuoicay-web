// Shapes of the tuoicay-api JSON answers (Java records in tuoicay-api).

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresInMinutes: number
  userId: number
  email: string
  gardenName: string
}

export interface UserResponse {
  id: number
  email: string
  gardenName: string
  createdAt: string
}
