import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '../context/authStore';
import { loginRequest, logoutRequest } from '../services/authApi';

export function useAuth() {
  const { user, accessToken, refreshToken, setSession, clearSession } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => loginRequest(email, password),
    onSuccess: (data) => {
      setSession(data);
      toast.success(`Welcome back, ${data.user.firstName}!`);
      navigate('/dashboard');
    },
    onError: () => {
      toast.error('Invalid email or password');
    },
  });

  const logout = async () => {
    try {
      await logoutRequest(refreshToken);
    } finally {
      clearSession();
      queryClient.clear();
      navigate('/login');
    }
  };

  return {
    user,
    isAuthenticated: !!accessToken,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    logout,
  };
}
