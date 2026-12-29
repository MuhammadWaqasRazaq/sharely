import axios from "axios";

// Yeh aik hi jagah hai jahan se frontend backend se baat karta hai.
// withCredentials ka matlab hai: login wali cookie har request ke saath jayegi.
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

export default api;
