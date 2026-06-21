import React, { useState, useEffect, useRef } from "react";
import { database, ref, get, onValue } from "../services/FirebaseService"; // Adjust the path accordingly
import AdminFooter from "./AdminFooter";
import AdminNavBar from "../admincomponents/AdminNavBar";



  import { auth } from "../services/FirebaseService";

  import { useNavigate } from "react-router-dom";

const convertTo12HourFormat = (time) => {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12; // Convert hour to 12-hour format (handle 12:00 PM correctly)
  const formattedTime = `${hour12}:${minute
    .toString()
    .padStart(2, "0")} ${suffix}`;
  return formattedTime;
};

const AdminScheduleList = () => {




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


  const [employees, setEmployees] = useState([]);
  const [schedules, setSchedules] = useState({});
  const [positions, setPositions] = useState({});
  const printRef = useRef(null);

  useEffect(() => {
    const employeesRef = ref(database, "EmployeesData");
    const schedulesRef = ref(database, "SchedulesData");
    const positionsRef = ref(database, "PositionData");

    // Employee listener
    const employeesListener = onValue(employeesRef, (snapshot) => {
      if (snapshot.exists()) {
        setEmployees(Object.values(snapshot.val()));
      } else {
        setEmployees([]);
      }
    });

    // Schedule listener
    const schedulesListener = onValue(schedulesRef, (snapshot) => {
      if (snapshot.exists()) {
        setSchedules(snapshot.val());
      } else {
        setSchedules({});
      }
    });

    // Position listener
    const positionsListener = onValue(positionsRef, (snapshot) => {
      if (snapshot.exists()) {
        setPositions(snapshot.val());
      } else {
        setPositions({});
      }
    });

    // Clean up listeners on component unmount
    return () => {
      employeesListener();
      schedulesListener();
      positionsListener();
    };
  }, []);

  const handlePrint = () => {
    const printContent = printRef.current.innerHTML;
    const originalContent = document.body.innerHTML;

    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload(); // Reload page to restore UI
  };

  // Combine employees with their schedules and positions
  const employeesWithSchedulesAndPositions = employees.map((employee) => {
    const schedule = schedules[employee.scheduleId];
    const position = positions[employee.positionId];
    return { ...employee, schedule, position };
  });

  const styles = {
    container: {
      margin: "20px",
      padding: "20px",
      fontFamily: "Arial, sans-serif",
      color: "#333",
    },
    button: {
      backgroundColor: "#007bff",
      color: "#fff",
      border: "none",
      padding: "10px 15px",
      borderRadius: "5px",
      cursor: "pointer",
      fontSize: "16px",
      marginBottom: "20px",
    },
    buttonHover: {
      backgroundColor: "#0056b3",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      marginTop: "20px",
    },
    th: {
      border: "1px solid #ddd",
      padding: "10px",
      backgroundColor: "#f4f4f4",
      textAlign: "left",
    },
    td: {
      border: "1px solid #ddd",
      padding: "8px",
      textAlign: "left",
    },
    totalRow: {
      fontWeight: "bold",
    },
    logoContainer: {
      textAlign: "center", // Centers the logo
      marginBottom: "10px", // Adds space below the logo
    },
    logo: {
      width: "100px", // Sets a size for the logo
      marginBottom: "10px", // Adds space below the logo
    },
  };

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
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Attendance</li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-body" id="DisplayScheduleList">
                    <div style={styles.container}>
                      <button
                        onClick={handlePrint}
                        style={styles.button}
                        onMouseOver={(e) =>
                          (e.target.style.backgroundColor =
                            styles.buttonHover.backgroundColor)
                        }
                        onMouseOut={(e) =>
                          (e.target.style.backgroundColor =
                            styles.button.backgroundColor)
                        }
                      >
                        <i className="fas fa-print"></i> Print Schedule List
                      </button>

                      <div ref={printRef}>
                        <div style={styles.logoContainer}>
                          <img
                            src="/assets/img/logo512.png"
                            alt="User Icon"
                            style={styles.logo}
                          />
                          <h2>Christ Life Academy</h2>
                          <h3>Foundation Inc.</h3>
                          <p></p>
                          <h5>
                            Block 56 Lot 2&3 Bautista Property Area D Zone 7,
                            Dasmariñas, 4114
                          </h5>
                        </div>
                        <h3 style={{ textAlign: "center" }}>
                          Employee Schedule List
                        </h3>
                        <div className="table-responsive">
                        <table style={styles.table}>
                          <thead>
                            <tr>
                              <th style={styles.th}>Employee Name</th>
                              <th style={styles.th}>Position</th>
                              <th style={styles.th}>Address</th>
                              <th style={styles.th}>Birthdate</th>
                              <th style={styles.th}>Contact</th>
                              <th style={styles.th}>
                                Schedule (Time In / Time Out)
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {employeesWithSchedulesAndPositions.map(
                              (employee, index) => (
                                <tr key={index}>
                                  <td
                                    style={styles.td}
                                  >{`${employee.firstname} ${employee.lastname}`}</td>
                                  <td style={styles.td}>
                                    {employee.position
                                      ? employee.position.postitle
                                      : "N/A"}
                                  </td>
                                  <td style={styles.td}>{employee.address}</td>
                                  <td style={styles.td}>
                                    {employee.birthdate}
                                  </td>
                                  <td style={styles.td}>
                                    {employee.contactInfo}
                                  </td>
                                  <td style={styles.td}>
                                    {employee.schedule
                                      ? `${convertTo12HourFormat(
                                          employee.schedule.timeIn
                                        )} - ${convertTo12HourFormat(
                                          employee.schedule.timeOut
                                        )}`
                                      : "No schedule"}
                                  </td>
                                </tr>
                              )
                            )}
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
      <AdminFooter />
    </>
  );
};

export default AdminScheduleList;
