import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import {
  RequireAdmin,
  RequireAuth,
  RequireGuest,
  RoleHomeRedirect,
} from './components/RouteGuards'
import Dashboard from './pages/Dashboard'
import Devices from './pages/Devices'
import DeviceDetails from './pages/DeviceDetails'
import ReportIssue from './pages/ReportIssue'
import Tickets from './pages/Tickets'
import NetworkSpeed from './pages/NetworkSpeed'
import Alerts from './pages/Alerts'
import Events from './pages/Events'
import Settings from './pages/Settings'
import Login from './pages/Login'
import SignUp from './pages/SignUp'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<RoleHomeRedirect />} />

        <Route
          path="/admin/dashboard"
          element={
            <RequireAdmin>
              <Dashboard />
            </RequireAdmin>
          }
        />
        <Route
          path="/user/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />

        <Route
          path="/devices"
          element={
            <RequireAdmin>
              <Devices />
            </RequireAdmin>
          }
        />
        <Route
          path="/devices/:id"
          element={
            <RequireAdmin>
              <DeviceDetails />
            </RequireAdmin>
          }
        />
        <Route
          path="/report"
          element={
            <RequireAuth>
              <ReportIssue />
            </RequireAuth>
          }
        />
        <Route
          path="/speed"
          element={
            <RequireAuth>
              <NetworkSpeed />
            </RequireAuth>
          }
        />
        <Route
          path="/alerts"
          element={
            <RequireAdmin>
              <Alerts />
            </RequireAdmin>
          }
        />
        <Route
          path="/events"
          element={
            <RequireAuth>
              <Events />
            </RequireAuth>
          }
        />
        <Route
          path="/tickets"
          element={
            <RequireAdmin>
              <Tickets />
            </RequireAdmin>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAdmin>
              <Settings />
            </RequireAdmin>
          }
        />

        <Route
          path="/login"
          element={
            <RequireGuest>
              <Login />
            </RequireGuest>
          }
        />
        <Route
          path="/signup"
          element={
            <RequireGuest>
              <SignUp />
            </RequireGuest>
          }
        />
        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </Layout>
  )
}

export default App
