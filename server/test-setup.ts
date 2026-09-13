if (!process.env.JWT_SECRET?.trim()) {
  process.env.JWT_SECRET = "ajzakhana-e2e-jwt-secret";
}
if (!process.env.VITE_APP_ID?.trim()) {
  process.env.VITE_APP_ID = "ajzakhana-e2e";
}
