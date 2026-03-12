import './globals.css';
import { AuthProvider } from '../contexts/AuthContext';
import { SocketProvider } from '../contexts/SocketContext';
import Navigation from '../components/layout/Navigation';

export const metadata = {
  title: 'LuxeSocial - Premium Social Platform',
  description: 'A refined social media experience with elegant design',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <SocketProvider>
            <Navigation />
            <main style={{ paddingTop: '72px', minHeight: '100vh' }}>
              {children}
            </main>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
