import axios from 'axios';

// "/api" é repassado à API pelo rewrite do next.config.ts, então não há CORS
export const api = axios.create({ baseURL: '/api' });
