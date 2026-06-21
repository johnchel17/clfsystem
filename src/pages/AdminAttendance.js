import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getDatabase, ref, remove, onValue, push, set } from "firebase/database";
import { DataTable } from "simple-datatables";
import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";
import "simple-datatables/dist/style.css";
import withReactContent from "sweetalert2-react-content";
import "./Swal.css";
import { useNavigate } from "react-router-dom";
import { auth } from "../services/FirebaseService";
import { get } from "../services/FirebaseService";

const MySwal = withReactContent(Swal);

const AdminAttendance = () => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEmpty, setIsEmpty] = useState(false);

  const db = getDatabase();
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;
        const adminRef = ref(db, "admin");
        const snapshot = await get(adminRef);

        let isAdmin = false;
        snapshot.forEach((adminSnapshot) => {
          if (adminSnapshot.val().email === userEmail) {
            isAdmin = true;
          }
        });

        if (!isAdmin) {
          await auth.signOut();
          navigate("/admin");
        }
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const employeeSnap = await get(ref(db, "EmployeesData"));
        if (employeeSnap.exists()) {
          const employeesList = Object.keys(employeeSnap.val()).map((key) => {
            const employee = employeeSnap.val()[key];
            return {
              id: key,
              firstname: employee.firstname,
              lastname: employee.lastname,
              cardNumber: employee.cardNumber,
            };
          });
          setEmployees(employeesList);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };

    fetchEmployees();
  }, [db]);

  const formatDate = (date) => {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(date).toLocaleDateString("en-US", options);
  };

  const formatTime = (time) => {
    const [hourStr, minuteStr] = time.split(":");
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10) || 0;
    const formattedHour = hour % 12 || 12;
    const formattedMinute = minute < 10 ? `0${minute}` : minute;
    return `${formattedHour}:${formattedMinute}`;
  };

  const isLate = (inTime, scheduleInTime) => {
    const gracePeriod = 15 * 60 * 1000;
    const inTimeStamp = new Date(`1970-01-01T${inTime}Z`).getTime();
    const scheduleTimeStamp = new Date(`1970-01-01T${scheduleInTime}Z`).getTime();
    return inTimeStamp > scheduleTimeStamp + gracePeriod ? "Late" : "On Time";
  };

  const isOvertime = (outTime, scheduledOutTime) => {
    const outTimeStamp = new Date(`1970-01-01T${outTime}Z`).getTime();
    const scheduledOutTimeStamp = new Date(`1970-01-01T${scheduledOutTime}Z`).getTime();
    if (outTimeStamp > scheduledOutTimeStamp) {
      const overtimeMs = outTimeStamp - scheduledOutTimeStamp;
      const overtimeHours = Math.floor(overtimeMs / (1000 * 60 * 60));
      const overtimeMinutes = Math.floor((overtimeMs % (1000 * 60 * 60)) / (1000 * 60));
      return `${overtimeHours}h ${overtimeMinutes}m`;
    }
    return "No Overtime";
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "On Time": return "badge badge-success";
      case "Late": return "badge badge-danger";
      case "In Progress": return "badge badge-warning";
      default: return "badge badge-secondary";
    }
  };

  const handleDeleteAttendance = async (attendanceKey) => {
    await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
      allowOutsideClick: false,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await remove(ref(db, `Attendance/${attendanceKey}`));
          Swal.fire("Deleted!", "The attendance record has been deleted.", "success");
        } catch (error) {
          console.error("Error deleting attendance:", error);
          Swal.fire("Error", "Failed to delete the attendance record.", "error");
        }
      }
    });
  };

  const showAttendanceLoggerSwal = async () => {
    let employeeId = "";
    let employeeCard = "";
    let timeIn = "12:00";
    let timeOut = "12:00";
    let date = new Date().toISOString().split("T")[0];

    MySwal.fire({
      title: "Log Attendance",
      html: `
        <div style="display: flex; flex-direction: column; align-items: center;">
          <label for="employee-select">Select Employee</label>
          <select id="employee-select" class="swal-input" style="width: 80%; margin-bottom: 10px;">
            <option value="">Select Employee</option>
            ${employees.map((e) => `<option value="${e.id}">${e.firstname} ${e.lastname} (Card: ${e.cardNumber})</option>`).join("")}
          </select>
          <label for="attendance-date">Select Date</label>
          <input id="attendance-date" class="swal-input" type="date" value="${date}" style="width: 80%; margin-bottom: 10px;">
          <label for="time-in">Time In</label>
          <input id="time-in" class="swal-input" type="time" value="${timeIn}" style="width: 80%; margin-bottom: 10px;">
          <label for="time-out">Time Out</label>
          <input id="time-out" class="swal-input" type="time" value="${timeOut}" style="width: 80%; margin-bottom: 10px;">
        </div>
      `,
      showCancelButton: true,
      allowOutsideClick: false,
      confirmButtonText: "Save",
      didOpen: () => {
        document.getElementById("employee-select").addEventListener("change", (e) => {
          employeeId = e.target.value;
          const selectedEmployee = employees.find(emp => emp.id === employeeId);
          employeeCard = selectedEmployee ? selectedEmployee.cardNumber : "";
        });
        document.getElementById("attendance-date").addEventListener("change", (e) => date = e.target.value);
        document.getElementById("time-in").addEventListener("change", (e) => timeIn = e.target.value);
        document.getElementById("time-out").addEventListener("change", (e) => timeOut = e.target.value);
      },
      preConfirm: () => ({ employeeId, employeeCard, date, timeIn, timeOut })
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { employeeId, employeeCard, date, timeIn, timeOut } = result.value;
        if (!employeeId || !employeeCard) {
          Swal.fire("Error", "Please select an employee.", "error");
          return;
        }
        const inDateTime = new Date(`${date}T${timeIn}`);
        const outDateTime = new Date(`${date}T${timeOut}`);
        const outUnixTimestamp = Math.floor(outDateTime.getTime() / 1000);
        const attendanceKey = `${employeeCard}_${outUnixTimestamp}`;
        try {
          await set(ref(db, `Attendance/${attendanceKey}`), {
            Key: attendanceKey,
            EmployeeKey: employeeId,
            EmployeeCard: employeeCard,
            InDate: date,
            InTime: timeIn,
            OutDate: date,
            OutTime: timeOut,
            OutFormatted: `${date} ${timeOut}`,
            OutUnixTimeStamp: outUnixTimestamp,
            InTimeStamp: Math.floor(inDateTime.getTime() / 1000),
            Status: "Completed",
            InFormatted: `${date} ${timeIn}`,
            InType: parseInt(timeIn.split(":")[0], 10) >= 12 ? "PM" : "AM",
            OutType: parseInt(timeOut.split(":")[0], 10) >= 12 ? "PM" : "AM",
          });
          Swal.fire("Added!", "Attendance has been logged successfully.", "success");
        } catch (error) {
          Swal.fire("Error", "Failed to log attendance.", "error");
        }
      }
    });
  };

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const attendanceSnap = await get(ref(db, "Attendance"));
        const employeesSnap = await get(ref(db, "EmployeesData"));
        const schedulesSnap = await get(ref(db, "SchedulesData"));

        const employees = employeesSnap.exists() ? employeesSnap.val() : {};
        const schedules = schedulesSnap.exists() ? schedulesSnap.val() : {};

        if (!attendanceSnap.exists()) {
          setIsEmpty(true);
          setAttendanceData([]);
          setLoading(false);
          return;
        }

        onValue(ref(db, "Attendance"), (snapshot) => {
          const data = snapshot.val();
          if (!data) {
            setIsEmpty(true);
            setAttendanceData([]);
            setLoading(false);
            return;
          }

          const updatedList = Object.values(data).map((record) => {
            const employee = employees[record.EmployeeKey] || {};
            const schedule = schedules[employee.scheduleId] || { timeIn: "08:00", timeOut: "17:00" };

            const formattedInDate = formatDate(record.InDate);
            const formattedInTime = formatTime(record.InTime) +" "+ record.InType;
            const status = isLate(record.InTime, schedule.timeIn);
            const employeeName = `${employee.firstname || "Unknown"} ${employee.lastname || ""}`;
            const formattedOutTime = record.OutTime ? formatTime(record.OutTime) +" "+ record.OutType : "-";
            const attendanceStatus = record.OutTime ? status : "In Progress";
            const overtime = record.OutTime ? isOvertime(record.OutTime, schedule.timeOut) : "No Overtime";

            return [
              formattedInDate,
              record.EmployeeKey || "-",
              employeeName,
              formattedInTime,
              formattedOutTime,
              overtime,
              `<small class="badge ${getStatusBadge(attendanceStatus)}"><i class="far fa-clock"></i> ${attendanceStatus} </small>`,
              `<button class="btn btn-danger btn-sm" onclick="window.deleteAttendance('${record.Key}')"><i class="fas fa-trash"></i> Delete</button>`
            ];
          });

          setAttendanceData(updatedList);
          setIsEmpty(updatedList.length === 0);
          setLoading(false);
        });
      } catch (error) {
        console.error("Error fetching attendance:", error);
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [db]);

  useEffect(() => {
    if (attendanceData.length > 0) {
      const table = new DataTable("#attendance-table", {
        data: {
          headings: ["Date", "Employee ID", "Name", "Time In", "Time Out", "Overtime", "Status", "Action"],
          data: attendanceData,
        },
        perPage: 10,
      });
      window.deleteAttendance = handleDeleteAttendance;
      return () => table.destroy();
    }
  }, [attendanceData]);

  return (
    <>
      <AdminNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Attendance</h1>
              </div>
            </div>
          </div>
        </section>
        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header">
                    <button className="btn btn-success" onClick={showAttendanceLoggerSwal}><i className="fas fa-plus"></i> Log Attendance</button>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table className="table table-bordered" id="attendance-table"></table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <AdminFooter />
    </>
  );
};

export default AdminAttendance;
