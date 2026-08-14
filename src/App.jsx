import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Register from './pages/Register';
import Menu from './pages/Menu';
import Settings from './pages/Settings';
import Reports from './pages/Reports';
import Dashboard from './pages/Dashboard';
import Website from './pages/Website';
import PublicOrder from './pages/PublicOrder';
import OrderConfirmation from './pages/OrderConfirmation';
import Layout from './components/Layout';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/order/:slug" element={<PublicOrder />} />
      <Route path="/order/:slug/confirmation/:orderId" element={<OrderConfirmation />} />

      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/register" element={<Register />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/website" element={<Website />} />
      </Route>
    </Routes>
  );
}

export default App;