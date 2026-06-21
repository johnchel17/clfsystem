import React, { useState, useEffect } from "react";
import { database, ref, onValue,auth,get } from "../services/FirebaseService";
import { NavLink } from "react-router-dom";
import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import DatePicker from "react-datepicker";  // Import DatePicker component
import "react-datepicker/dist/react-datepicker.css";  // Import the styles
import DashboardNotifications from "../admincomponents/DashboardNotifications";// notications
import NotificationBell from "../admincomponents/NotificationBell";// noticationsbell

const AdminDashboard = () => {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [schedules, setSchedules] = useState({});
  const [onTimeCount, setOnTimeCount] = useState(0);
  const [lateCount, setLateCount] = useState(0);
  const [onTimePercentage, setOnTimePercentage] = useState(0);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [dataLoaded, setDataLoaded] = useState({
    employees: false,
    attendance: false,
    schedules: false,
  });
  const [yearlyStats, setYearlyStats] = useState([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const navigate = useNavigate();
  

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;

        // Check if the user is an admin
        const adminRef = ref(database, "admin");
        const snapshot = await get(adminRef);

        let isAdmin = false;
        snapshot.forEach((adminSnapshot) => {
          if (adminSnapshot.val().email === userEmail) {
            isAdmin = true;
          }
        });

        if (isAdmin) {
   
        } else {
          await auth.signOut();
          navigate("/admin"); // Redirect to home or login page
        }
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [navigate]);


  useEffect(() => {
    const employeesRef = ref(database, "EmployeesData");
    onValue(employeesRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const employeesList = Object.entries(data).map(([key, value]) => ({
          EmployeeKey: key,
          ...value,
        }));
        setEmployees(employeesList);
        setEmployeeCount(employeesList.length);
        setDataLoaded((prev) => ({ ...prev, employees: true }));
      }
    });

    const attendanceRef = ref(database, "Attendance");
    onValue(attendanceRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const attendanceList = Object.values(data);
        setAttendance(attendanceList);
        setDataLoaded((prev) => ({ ...prev, attendance: true }));
      }
    });

    const schedulesRef = ref(database, "SchedulesData");
    onValue(schedulesRef, (snapshot) => {
      if (snapshot.exists()) {
        setSchedules(snapshot.val());
        setDataLoaded((prev) => ({ ...prev, schedules: true }));
      }
    });
  }, []);

  useEffect(() => {
    if (dataLoaded.employees && dataLoaded.attendance && dataLoaded.schedules) {
      calculateAttendance(attendance);
      generateYearlyStats(attendance);
    }
  }, [dataLoaded, selectedYear]);

  const calculateAttendance = (attendanceList) => {
    const today = new Date()
      .toLocaleString("en-US", { timeZone: "Asia/Manila" })
      .split(",")[0]
      .split("/");
    const formattedToday = `${today[2]}-${today[0].padStart(
      2,
      "0"
    )}-${today[1].padStart(2, "0")}`;
    let onTime = 0;
    let late = 0;

    const todayAttendance = attendanceList.filter((entry) => {
      const attendanceDate = entry.InFormatted.split(" ")[0];
      return attendanceDate === formattedToday;
    });

    todayAttendance.forEach((entry) => {
      const inFormatted = entry.InFormatted;
      const employee = employees.find(
        (emp) => emp.EmployeeKey === entry.EmployeeKey
      );
      const schedule = schedules[employee?.scheduleId];

      if (schedule && schedule.timeIn) {
        let scheduledTimeIn = schedule.timeIn;
        let inTime = inFormatted.split(" ")[1];

        if (scheduledTimeIn && scheduledTimeIn.split(":").length === 2) {
          scheduledTimeIn += ":00";
        }

        if (inTime && inTime.split(":").length === 2) {
          inTime += ":00";
        }

        const scheduledTimeInSeconds = timeToSeconds(scheduledTimeIn);
        const gracePeriodSeconds = 15 * 60;
        const allowedTimeInSeconds =
          scheduledTimeInSeconds + gracePeriodSeconds;

        const inTimeInSeconds = timeToSeconds(inTime);

        if (!isNaN(scheduledTimeInSeconds) && !isNaN(inTimeInSeconds)) {
          if (inTimeInSeconds <= allowedTimeInSeconds) {
            onTime++;
          } else {
            late++;
          }
        }
      }
    });

    setOnTimeCount(onTime);
    setLateCount(late);
    setOnTimePercentage(
      todayAttendance.length > 0
        ? ((onTime / todayAttendance.length) * 100).toFixed(2)
        : 0
    );
  };

  const generateYearlyStats = (attendanceList) => {
    // Create a new stats array with months initialized to 0
    let stats = Array.from({ length: 12 }, (_, month) => ({
      month: new Date(0, month).toLocaleString("default", { month: "short" }),
      onTime: 0,
      late: 0,
    }));
  
    attendanceList.forEach((entry) => {
      let [date, time] = entry.InFormatted.split(" ");
      let [year, month, day] = date.split("-").map(Number);
  
      // Check if the entry's year matches the selected year
      if (year === Number(selectedYear)) {
        let employee = employees.find(emp => emp.EmployeeKey === entry.EmployeeKey);
        let schedule = schedules[employee?.scheduleId];
  
        if (schedule && schedule.timeIn) {
          let scheduledTimeIn = schedule.timeIn;
          
          // Ensure both scheduled time and attendance time have seconds
          if (scheduledTimeIn.split(":").length === 2) scheduledTimeIn += ":00";
          if (time.split(":").length === 2) time += ":00";
  
          let scheduledTimeInSeconds = timeToSeconds(scheduledTimeIn);
          let inTimeInSeconds = timeToSeconds(time);
          let gracePeriodSeconds = 15 * 60;
  
          // Make sure we are working with valid times
          if (!isNaN(scheduledTimeInSeconds) && !isNaN(inTimeInSeconds)) {
            // Update the stats array directly without mutation
            if (inTimeInSeconds <= scheduledTimeInSeconds + gracePeriodSeconds) {
              stats[month - 1] = {
                ...stats[month - 1],
                onTime: stats[month - 1].onTime + 1
              };
            } else {
              stats[month - 1] = {
                ...stats[month - 1],
                late: stats[month - 1].late + 1
              };
            }
          }
        }
      }
    });
  
    // Use setYearlyStats to update the state, ensuring immutability
    setYearlyStats([...stats]);
  };
  
  

  const timeToSeconds = (time) => {
    const parts = time?.split(":").map(Number);
    if (!parts || parts.length !== 3 || parts.some(isNaN)) return NaN;
    const [hours, minutes, seconds] = parts;
    return hours * 3600 + minutes * 60 + seconds;
  };
  
  

  return (
    
    <div>
      <AdminNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Dashboard</h1>
              </div>
            </div>
          </div>
        </section>
        <div className="d-flex justify-content-end align-items-center">
  <NotificationBell
    attendance={attendance}
    employees={employees}
    schedules={schedules}
  />
</div>

        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-lg-3 col-xs-6">
                <NavLink to="/admin/employee">
                  <div className="small-box bg-primary">
                    <div className="inner">
                      <h3>{employeeCount}</h3>
                      <p>Total Employees</p>
                    </div>
                    <div className="icon">
                      <i className="ion ion-person-stalker"></i>
                    </div>
                  </div>
                </NavLink>
              </div>
              <div className="col-lg-3 col-xs-6">
                <NavLink to="/admin/attendance">
                  <div className="small-box bg-green">
                    <div className="inner">
                      <h3>
                        {onTimePercentage}
                        <sup>%</sup>
                      </h3>
                      <p>On Time Percentage</p>
                    </div>
                    <div className="icon">
                      <i className="ion ion-pie-graph"></i>
                    </div>
                  </div>
                </NavLink>
              </div>
              <div className="col-lg-3 col-xs-6">
                <NavLink to="/admin/attendance">
                  <div className="small-box bg-yellow">
                    <div className="inner">
                      <h3>{onTimeCount}</h3>
                      <p>On Time Today</p>
                    </div>
                    <div className="icon">
                      <i className="ion ion-clock"></i>
                    </div>
                  </div>
                </NavLink>
              </div>
              <div className="col-lg-3 col-xs-6">
                <NavLink to="/admin/attendance">
                  <div className="small-box bg-red">
                    <div className="inner">
                      <h3>{lateCount}</h3>
                      <p>Late Today</p>
                    </div>
                    <div className="icon">
                      <i className="ion ion-alert-circled"></i>
                    </div>
                  </div>
                </NavLink>
              </div>
            </div>
            <div className="row">
  
</div>

            <div className="card mt-3">
  <div className="card-body p-3">
    <div className="d-flex flex-wrap gap-3 justify-content-between">
      
      {/* Bar Chart */}
      
      <div style={{ flex: "1 1 48%", minWidth: "300px" }}>
        <h5 className="card-title"></h5>
        <label>Select Year:</label>
                            <DatePicker
                              selected={new Date(selectedYear, 0, 1)} // Defaulting to Jan 1 of selected year
                              onChange={(date) => setSelectedYear(date.getFullYear())}
                              showYearPicker // Show year picker
                              dateFormat="yyyy" // Display only the year
                            />
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={yearlyStats}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="onTime" fill="#28a745" name="On Time" />
            <Bar dataKey="late" fill="#dc3545" name="Late" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Attendance Table */}
      <div style={{ flex: "1 1 48%", minWidth: "300px", maxHeight: "320px", overflowY: "auto" }}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="mb-0">Recent Attendance</h5>
          <NavLink to="/admin/attendance" className="btn btn-sm btn-primary">
            View Full Attendance
          </NavLink>
        </div>
        <table className="table table-bordered table-sm mb-0">
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>Time In</th>
              <th>Time Out</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {attendance.slice(0, 5).map((record, index) => {
              const employee = employees.find(emp => emp.EmployeeKey === record.EmployeeKey) || {};
              const schedule = schedules[employee.scheduleId] || { timeIn: "08:00", timeOut: "17:00" };
              const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
              const formatTime = (timeStr) => {
                if (!timeStr) return "-";
                const [h, m] = timeStr.split(":").map(Number);
                const ampm = h >= 12 ? "PM" : "AM";
                return `${(h % 12 || 12)}:${m.toString().padStart(2, "0")} ${ampm}`;
              };
              const inTime = record.InTime;
              const outTime = record.OutTime;
              const toSeconds = (t) => {
                const [h, m] = t.split(":").map(Number);
                return h * 3600 + m * 60;
              };
              const status = outTime
                ? (toSeconds(inTime) > toSeconds(schedule.timeIn) + 900 ? "Late" : "On Time")
                : "In Progress";
              const badgeClass = {
                "On Time": "badge badge-success",
                "Late": "badge badge-danger",
                "In Progress": "badge badge-warning",
              }[status] || "badge badge-secondary";

              return (
                <tr key={index}>
                  <td>{formatDate(record.InDate)}</td>
                  <td>{employee.firstname || "Unknown"} {employee.lastname || ""}</td>
                  <td>{formatTime(inTime)}</td>
                  <td>{formatTime(outTime)}</td>
                  <td><span className={badgeClass}>{status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  </div>
</div>

          </div>
        </section>
      </div>
      <AdminFooter />
    </div>
  );
};

export default AdminDashboard;
