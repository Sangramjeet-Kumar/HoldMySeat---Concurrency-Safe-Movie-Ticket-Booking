import { useQuery } from '@tanstack/react-query'

const endpoint = import.meta.env.VITE_BACKEND_URL || 'http://localhost:9000/api/v1'
const base = endpoint === 'http://localhost:9000/api/v1' && location.hostname === '127.0.0.1'
  ? '/api/v1' : endpoint

export async function request(path, method = 'GET', data) {
  let response
  try {
    response = await fetch(base + path, {
      credentials: 'include', method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(data),
    })
  } catch {
    throw new Error('Cannot reach HoldMySeat. Check that the API is running.')
  }
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) throw Object.assign(new Error(result.message), { status: response.status })
  return result
}

export function useApi(path, options) {
  return useQuery({ queryKey: [path], queryFn: () => request(path), ...options })
}
