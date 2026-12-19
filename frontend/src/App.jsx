import { useEffect, useRef } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { router } from './routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function SessionCacheSync({ children }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const prevUserIdRef = useRef(user?.id ?? null);

  useEffect(() => {
    const nextId = user?.id ?? null;
    if (prevUserIdRef.current !== nextId) {
      qc.clear();
      prevUserIdRef.current = nextId;
    }
  }, [user?.id, qc]);

  return children;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SessionCacheSync>
          <RouterProvider router={router} />
        </SessionCacheSync>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
