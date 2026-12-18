import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ChatWidget from './components/ChatWidget';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Recruitment from './pages/Recruitment';
import Learning from './pages/Learning';
import People from './pages/People';
import EmployeeHub from './pages/EmployeeHub';
import LeaveManagement from './pages/LeaveManagement';
import Workflows from './pages/Workflows';
import Policies from './pages/Policies';

const HR_ROLES = ['admin', 'hr'];

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user?.role === 'employee' ? '/employee-hub' : '/'} replace />;
}

function Shell() {
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  const isPolicies = location.pathname === '/policies';
  return (
    <div className="app-shell">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      <div className="main-area">
        <Topbar onMenu={() => setMenu(true)} />
        <Routes>
          <Route path="/" element={<ProtectedRoute roles={HR_ROLES}><Dashboard /></ProtectedRoute>} />
          <Route path="/recruitment" element={<ProtectedRoute roles={HR_ROLES}><Recruitment /></ProtectedRoute>} />
          <Route path="/learning" element={<Learning />} />
          <Route path="/people" element={<ProtectedRoute roles={HR_ROLES}><People /></ProtectedRoute>} />
          <Route path="/employee-hub" element={<EmployeeHub />} />
          <Route path="/leave-management" element={<ProtectedRoute roles={HR_ROLES}><LeaveManagement /></ProtectedRoute>} />
          <Route path="/workflows" element={<ProtectedRoute roles={HR_ROLES}><Workflows /></ProtectedRoute>} />
          <Route path="/policies" element={<Policies />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </div>
      {!isPolicies && <ChatWidget />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<ProtectedRoute><Shell /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
