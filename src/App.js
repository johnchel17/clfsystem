import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AdminLogin from "./pages/AdminLogin";
import StaffLogin from "./pages/StaffLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAttendance from "./pages/AdminAttendance";
import AdminPosition from "./pages/AdminPosition";
import AdminSchedules from "./pages/AdminSchedules";
import AdminEmployee from "./pages/AdminEmployee";
import AdminCashAdvance from "./pages/AdminCashAdvance";
import AdminLeave from "./pages/AdminLeave";
import AdminPayroll from "./pages/AdminPayroll";
import AdminScheduleList from "./pages/AdminScheduleList";
import StaffDashboard from "./pages/StaffDashboard";
import StaffCashAdvance from "./pages/StaffCashAdvance";
import StaffLeave from "./pages/StaffLeave";
import StaffPayroll from "./pages/StaffPayroll";

function App() {
  return (
    <Router>
      <Routes> 
        <Route>
          <Route path="" element={<StaffLogin/>} />
          <Route path="" element={<StaffLogin/>} />
          <Route path="/staff" element={<StaffLogin/>} />
          <Route path="/staff/dashboard" element={<StaffDashboard/>} />
          <Route path="/staff/cashadvance" element={<StaffCashAdvance/>} />


          <Route path="/staff/leave" element={<StaffLeave/>} />
          <Route path="/staff/payroll" element={<StaffPayroll/>} />
          <Route path="/admin" element={<AdminLogin/>} />
          <Route path="/admin/dashboard" element={<AdminDashboard/>} />
          <Route path="/admin/attendance" element={<AdminAttendance/>} />
          <Route path="/admin/position" element={<AdminPosition/>} />
          <Route path="/admin/schedule" element={<AdminSchedules/>} />
          <Route path="/admin/employee" element={<AdminEmployee/>} />
          <Route path="/admin/cashadvance" element={<AdminCashAdvance/>} />
          <Route path="/admin/leave" element={<AdminLeave/>} />
          <Route path="/admin/payroll" element={<AdminPayroll/>} />
          <Route path="/admin/schedulelist" element={<AdminScheduleList/>} />\
           <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
