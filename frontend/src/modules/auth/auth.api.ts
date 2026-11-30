import { apiRequest } from "@/shared/api/client";
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from "./auth.types";

export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMeRequest(): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>("/api/auth/me");
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await apiRequest<{ loggedOut: boolean }>("/api/auth/logout", {
    method: "POST",
    body: JSON.stringify({}),
  });
}
