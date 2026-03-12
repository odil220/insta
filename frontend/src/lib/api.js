import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = Cookies.get('refreshToken');
        if (refreshToken) {
          const response = await axios.post(
            `${API_URL}/auth/refresh`,
            { refreshToken },
            { withCredentials: true }
          );
          
          const { accessToken } = response.data.data;
          Cookies.set('accessToken', accessToken, { expires: 15 / 1440 });
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
};

// Users
export const usersAPI = {
  getProfile: (username) => api.get(`/users/${username}`),
  updateProfile: (data) => api.put('/users/profile', data),
  uploadProfilePicture: (formData) => api.put('/users/profile-picture', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  uploadCoverPhoto: (formData) => api.put('/users/cover-photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  search: (query) => api.get('/users/search', { params: { q: query } }),
  follow: (userId) => api.post(`/users/${userId}/follow`),
  unfollow: (userId) => api.delete(`/users/${userId}/follow`),
  getFollowers: (userId, page = 1) => api.get(`/users/${userId}/followers`, { params: { page } }),
  getFollowing: (userId, page = 1) => api.get(`/users/${userId}/following`, { params: { page } }),
};

// Posts
export const postsAPI = {
  getFeed: (cursor) => api.get('/posts/feed', { params: { cursor } }),
  getUserPosts: (username, cursor) => api.get(`/posts/user/${username}`, { params: { cursor } }),
  getPost: (postId) => api.get(`/posts/${postId}`),
  createPost: (formData) => api.post('/posts', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deletePost: (postId) => api.delete(`/posts/${postId}`),
  likePost: (postId) => api.post(`/posts/${postId}/like`),
  unlikePost: (postId) => api.delete(`/posts/${postId}/like`),
  getComments: (postId, cursor) => api.get(`/posts/${postId}/comments`, { params: { cursor } }),
  addComment: (postId, text) => api.post(`/posts/${postId}/comments`, { text }),
  deleteComment: (postId, commentId) => api.delete(`/posts/${postId}/comments/${commentId}`),
};

// Messages
export const messagesAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getOrCreateConversation: (userId) => api.get(`/messages/conversations/user/${userId}`),
  getMessages: (conversationId, cursor) => api.get(`/messages/conversations/${conversationId}`, { params: { cursor } }),
  sendMessage: (data) => api.post('/messages', data),
  markAsRead: (conversationId) => api.put(`/messages/conversations/${conversationId}/read`),
};

// Notifications
export const notificationsAPI = {
  getNotifications: (page = 1, unreadOnly = false) => api.get('/notifications', { params: { page, unreadOnly } }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (notificationId) => api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export default api;
