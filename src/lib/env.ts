/** URL du backend (Express + Socket.IO), sans slash final. */
export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8040'
).replace(/\/$/, '')
