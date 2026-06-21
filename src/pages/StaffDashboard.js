import { useState, useEffect, useRef } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getDatabase, ref, onValue, get } from "firebase/database";
import { DataTable } from "simple-datatables";  // Import DataTable
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import StaffNavBar from "../staffcomponents/StaffNavBar";
import StaffFooter from "./StaffFooter";

import {
  auth,
  provider,
  signInWithPopup,
  database,

} from "../services/FirebaseService";

const StaffDashboard = () => {
  const auth = getAuth();
  const db = getDatabase();
  const [employee, setEmployee] = useState(null);
  const [position, setPosition] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [userEmail, setUserEmail] = useState(null);
  const tableRef = useRef(null);  // Ref to store the DataTable instance
  const navigate = useNavigate();

  // Format time to AM/PM
  const formatTimeToAMPM = (time) => {
    const [hours, minutes] = time.split(":");
    let hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    hour = hour ? hour : 12; // the hour '0' should be '12'
    const minute = minutes || "00";
    return `${hour}:${minute} ${ampm}`;
  };

  // Format date to "Month Day, Year"
  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "long", day: "numeric" };
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", options);
  };

  // Check if the employee is late
  const isLate = (inTime, scheduleInTime) => {
    const gracePeriod = 15 * 60 * 1000; // 15 minutes grace period in milliseconds
    const inTimeStamp = new Date(`1970-01-01T${inTime}Z`).getTime();
    const scheduleTimeStamp = new Date(`1970-01-01T${scheduleInTime}Z`).getTime();
    return inTimeStamp > scheduleTimeStamp + gracePeriod ? "Late" : "On Time";
  };

  // Check if the employee has overtime
  const isOvertime = (outTime, scheduledOutTime) => {
    const overtimeThreshold = 0; // You can set this threshold if needed (e.g., 0 minutes overtime is considered)
    const outTimeStamp = new Date(`1970-01-01T${outTime}Z`).getTime();
    const scheduledOutTimeStamp = new Date(`1970-01-01T${scheduledOutTime}Z`).getTime();

    if (outTimeStamp > scheduledOutTimeStamp) {
      const overtimeMs = outTimeStamp - scheduledOutTimeStamp;
      const overtimeHours = Math.floor(overtimeMs / (1000 * 60 * 60)); // Convert milliseconds to hours
      const overtimeMinutes = Math.floor((overtimeMs % (1000 * 60 * 60)) / (1000 * 60)); // Convert remaining milliseconds to minutes
      return `${overtimeHours}h ${overtimeMinutes}m`;
    }
    return "No Overtime";
  };

  // Get status badge class
  const getStatusBadge = (status) => {
    switch (status) {
      case "On Time":
        return "badge badge-success";
      case "Late":
        return "badge badge-danger";
      case "In Progress":
        return "badge badge-warning";
      default:
        return "badge badge-secondary"; // Default for unknown or incomplete status
    }
  };



  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;

        // Check if the user is staff
        const EmployeeRef = ref(database, "EmployeesData");
        const snapshot = await get(EmployeeRef);

        let isEmployee = false;
        snapshot.forEach((employeeSnap) => {
          if (employeeSnap.val().gmail === userEmail) {
            isEmployee = true;
            setUserEmail(user.email);
          }
        });

        if (isEmployee) {

        } else {
          await auth.signOut();
          navigate("/staff/"); // Redirect to home or login page
        }
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [navigate]);














  // Fetch employee, position, schedule, and attendance data based on email
  useEffect(() => {
    if (userEmail) {
      console.log(userEmail);
  
      const employeesRef = ref(db, "EmployeesData");
      onValue(employeesRef, (snapshot) => {
        if (snapshot.exists()) {
          const employees = snapshot.val();
          const employeeData = Object.entries(employees).find(
            ([, data]) => data.gmail === userEmail
          );
  
          if (employeeData) {
            const [key, data] = employeeData;
  
            // Set employee data
            setEmployee({ EmployeeKey: key, ...data });
  
            // Fetch position data if positionId exists
            if (data.positionId) {
              const positionRef = ref(db, `PositionData/${data.positionId}`);
              onValue(positionRef, (posSnap) => {
                if (posSnap.exists()) setPosition(posSnap.val());
              });
            }
  
            // Fetch schedule data if scheduleId exists
            if (data.scheduleId) {
              const scheduleRef = ref(db, `SchedulesData/${data.scheduleId}`);
              onValue(scheduleRef, (schedSnap) => {
                if (schedSnap.exists()) setSchedule(schedSnap.val());
              });
            }
  
            // Fetch attendance data only once (skip if data already fetched)
            const attendanceRef = ref(db, "Attendance");
            onValue(attendanceRef, (attSnap) => {
              if (attSnap.exists()) {
                const attData = Object.values(attSnap.val()).filter(
                  (entry) => entry.EmployeeKey === key
                );
  
                if (attData.length) {
                  const formattedData = attData.map((record) => {
                    const formattedInTime = formatTimeToAMPM(record.InTime);  // Convert InTime to AM/PM format
                    const formattedOutTime = record.OutTime ? formatTimeToAMPM(record.OutTime) : "-";  // Convert OutTime to AM/PM format
                    const status = isLate(record.InTime, schedule?.timeIn);
                    const overtime = record.OutTime ? isOvertime(record.OutTime, schedule?.timeOut) : "No Overtime";
  
                    return {
                      ...record,
                      InFormatted: formattedInTime,
                      OutFormatted: formattedOutTime,
                      Status: status,
                      Overtime: overtime,
                      DateFormatted: formatDate(record.InDate), // Format Date to Month Day, Year
                    };
                  });
                  setAttendance(formattedData.reverse());
                }
              }
            });
          }
        }
      });
    }
  }, [userEmail, db]);
  // Fetch data when userEmail changes

  // Initialize DataTable when attendance data is available
  useEffect(() => {
    if (attendance.length > 0 && !tableRef.current) {
      const table = new DataTable("#attendance-table", {
        data: {
          headings: ["Date", "Time In", "Time Out", "Overtime", "Status"],
          data: attendance.map((record) => [
            record.DateFormatted,  // Displaying the formatted date like "March 15, 2025"
            record.InFormatted,  // Displaying the formatted InTime
            record.OutFormatted || "-",  // Displaying the formatted OutTime
            record.Overtime || "0",
            `<span class="${getStatusBadge(record.Status)}">${record.Status}</span>`, // Applying badge for status
          ]),
        },
        perPage: 10,
      });

      tableRef.current = table;
    }

    return () => {
      if (tableRef.current) {
        tableRef.current.destroy();
        tableRef.current = null; // Clean up the table instance
      }
    };
  }, [attendance]); // Only trigger this effect when attendance data changes

  return (
    <div>
      <StaffNavBar />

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

        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-md-12">
                <div className="card bg-light d-flex flex-fill">
                  <div className="card-header text-muted border-bottom-0">
               
                  </div>
                  <div className="card-body pt-0">
                    <div className="row">
                      <div className="col-3">
                        <h2 className="lead">
                          <b>{employee ? `${employee.firstname} ${employee.lastname}` : "EMPLOYEENAME"}</b>
                        </h2>
                        <p className="text-muted text-sm">
                          <b>Employee ID: </b> {employee?.EmployeeKey || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Card Number: </b> {employee?.cardNumber || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Address: </b> {employee?.address || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Gmail: </b> {employee?.gmail || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Phone number: </b> {employee?.contactInfo || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Birth Date: </b> {employee?.birthdate || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Position: </b> {position?.postitle || "-"}
                        </p>
                        <p className="text-muted text-sm">
                          <b>Schedule: </b> {schedule ? `${formatTimeToAMPM(schedule.timeIn)} - ${formatTimeToAMPM(schedule.timeOut)}` : "-"}
                        </p>
                      </div>
                      <div className="col-9">
                        <div className="table-responsive">
                          <table className="table table-bordered" id="attendance-table">
                            <thead>
                              <tr>
                                <th>Date</th>
                                <th>Time In</th>
                                <th>Time Out</th>
                                <th>Overtime</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {/* Data will be populated by DataTable */}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <StaffFooter />
    </div>
  );
};

export default StaffDashboard;
