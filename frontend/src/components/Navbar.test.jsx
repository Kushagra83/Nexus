import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import Navbar from './Navbar';

const renderNavbar = (user = null) => {
  return render(
    <BrowserRouter>
      <AuthContext.Provider value={{ user, logout: vi.fn() }}>
        <SocketContext.Provider value={{ socket: null }}>
          <Navbar />
        </SocketContext.Provider>
      </AuthContext.Provider>
    </BrowserRouter>
  );
};

describe('Navbar Component', () => {
  it('renders correctly for unauthenticated users', () => {
    renderNavbar(null);
    expect(screen.getByText('Nexus')).toBeInTheDocument();
    expect(screen.getByText('Log in')).toBeInTheDocument();
    expect(screen.getByText('Sign up')).toBeInTheDocument();
  });

  it('renders correctly for authenticated users', () => {
    const mockUser = { _id: '123', name: 'John Doe', role: 'user' };
    renderNavbar(mockUser);
    
    expect(screen.getByText('Nexus')).toBeInTheDocument();
    expect(screen.getByText('Log out')).toBeInTheDocument();
    expect(screen.getByTitle('Search')).toBeInTheDocument();
    expect(screen.getByTitle('Messages')).toBeInTheDocument();
    expect(screen.getByTitle('Notifications')).toBeInTheDocument();
  });
});
