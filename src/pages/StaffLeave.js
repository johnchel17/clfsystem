import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { ref, set, push, onValue, remove, get } from "../services/FirebaseService"; // Adjust FirebaseService import as needed
import { onAuthStateChanged } from "firebase/auth"; // Firebase Authentication
import StaffNavBar from "../staffcomponents/StaffNavBar"; // Adjust this import path as needed
import StaffFooter from "./StaffFooter"; // No changes made to the footer
import "./Swal.css";
import { DataTable } from "simple-datatables";
import { auth, database } from "../services/FirebaseService"; // Adjust to your Firebase config
import { NavLink, useNavigate, useLocation } from "react-router-dom";

const MySwal = withReactContent(Swal);

const StaffLeave = () => {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [employeeData, setEmployeeData] = useState(null);
  const [userEmail, setUserEmail] = useState("");  // State to store user's email
  const navigate = useNavigate();
  // Fetch userEmail from Firebase Authentication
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



  // Fetch logged-in employee's information based on email
  useEffect(() => {
    if (userEmail) {
      const employeesRef = ref(database, "EmployeesData");
      onValue(employeesRef, (snapshot) => {
        if (snapshot.exists()) {
          const employees = snapshot.val();
          const employeeData = Object.entries(employees).find(
            ([, data]) => data.gmail === userEmail // Match the email in the database
          );

          if (employeeData) {
            const [key, data] = employeeData;
            setEmployeeData({ EmployeeKey: key, ...data }); // Set the employee's data
          }
        }
      });
    }
  }, [userEmail]); // Triggered whenever userEmail is set

  useEffect(() => {
    if (employeeData) {
      // Fetch leave requests for the logged-in employee
      const leaveRequestsRef = ref(database, "LeaveRequests");
      const unsubscribe = onValue(leaveRequestsRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const employeeLeaveRequests = Object.entries(data)
            .map(([key, value]) => ({ key, ...value }))
            .filter((leave) => leave.employeeID === employeeData.EmployeeKey); // Only show leave requests for the logged-in employee
          setLeaveRequests(employeeLeaveRequests);
        } else {
          setLeaveRequests([]);
        }
      });

      return () => {
        unsubscribe();
      };
    }
  }, [employeeData]); // Triggered when employeeData is set

  // Function to format date to "Month Day, Year"
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const requestLeave = async () => {
    let leaveStartDate = "";
    let leaveEndDate = "";
    let leaveReason = "";

    MySwal.fire({
      title: "Request Leave",
      html: `
        <div class="swal-input-container">
          <label class="swal-label" for="leave-start-date">Leave Start Date</label>
          <input id="leave-start-date" class="swal-input" type="date" value="${leaveStartDate}">
          <label class="swal-label" for="leave-end-date">Leave End Date</label>
          <input id="leave-end-date" class="swal-input" type="date" value="${leaveEndDate}">
          <label class="swal-label" for="leave-reason">Reason</label>
          <textarea id="leave-reason" class="swal-input" rows="4">${leaveReason}</textarea>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Save",
      allowOutsideClick: false,
      cancelButtonText: "Cancel",
      customClass: {
        popup: "custom-swal-popup",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "swal-input",
      },
      didOpen: () => {
        const startDateInput = document.getElementById("leave-start-date");
        const endDateInput = document.getElementById("leave-end-date");
        const reasonInput = document.getElementById("leave-reason");

        startDateInput.addEventListener("change", (e) => {
          leaveStartDate = e.target.value;
        });

        endDateInput.addEventListener("change", (e) => {
          leaveEndDate = e.target.value;
        });

        reasonInput.addEventListener("change", (e) => {
          leaveReason = e.target.value;
        });
      },
      preConfirm: () => {
        return { leaveStartDate, leaveEndDate, leaveReason };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { leaveStartDate, leaveEndDate, leaveReason } = result.value;

        if (!leaveStartDate || !leaveEndDate || !leaveReason) {
          Swal.fire("Error", "Please fill in all fields.", "error");
          return;
        }

        const newKey = push(ref(database, "LeaveRequests")).key;

        try {
          await set(ref(database, `LeaveRequests/${newKey}`), {
            employeeID: employeeData?.EmployeeKey,
            firstName: employeeData?.firstname,
            lastName: employeeData?.lastname,
            leaveStartDate,
            leaveEndDate,
            leaveReason,
            status: "Pending",
            dateRequested: new Date().toISOString(),
          });

          Swal.fire("Added!", "Leave request has been logged successfully.", "success");
        } catch (error) {
          console.error("Error logging leave request:", error);
          Swal.fire("Error", "Failed to log leave request.", "error");
        }
      }
    });
  };

  useEffect(() => {
    if (leaveRequests.length > 0) {
      const table = new DataTable("#leave-table", {
        data: {
          headings: [
            "Leave Period",
            "Reason",
            "Status",
            "Action",
          ],
          data: leaveRequests.map((leave) => [
            // Format leave period to show as "March 5, 2025 - March 6, 2025"
            `${formatDate(leave.leaveStartDate)} - ${formatDate(leave.leaveEndDate)}`,
            leave.leaveReason || "N/A",
            `<small class="badge ${
              leave.status === "Pending"
                ? "badge-warning"
                : leave.status === "Approved"
                ? "badge-success"
                : "badge-danger"
            }">${leave.status}</small>`,
            `
              ${leave.status === "Pending"
                ? `<button onclick="window.deleteLeaveRequest('${leave.key}')" class="btn btn-danger btn-sm"><i class="fas fa-trash"></i> Delete</button>`
                : ""}
            `,
          ]),
        },
        perPage: 10,
      });

      window.deleteLeaveRequest = deleteLeaveRequest;

      return () => {
        table.destroy();
      };
    }
  }, [leaveRequests]);

  const deleteLeaveRequest = async (key) => {
    try {
      const result = await Swal.fire({
        title: "Are you sure?",
        text: "You won't be able to revert this action!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        allowOutsideClick: false,
        confirmButtonText: "Yes, delete it!",
      });

      if (result.isConfirmed) {
        await remove(ref(database, `LeaveRequests/${key}`));
        Swal.fire("Deleted!", "Your leave request has been deleted.", "success");
      }
    } catch (error) {
      console.error("Error deleting leave request:", error);
      Swal.fire("Error", "Failed to delete the leave request.", "error");
    }
  };

  return (
    <>
      <StaffNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Leave Requests</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Leave Requests</li>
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
                  <div className="card-header">
                    <button
                      className="btn btn-success"
                      onClick={requestLeave}
                    >
                      <i className="fas fa-plus"></i> Request Leave
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table
                        className="table table-bordered"
                        id="leave-table"
                      >
                        <thead>
                          <tr>
                            <th>Leave Period</th>
                            <th>Reason</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* Data will be populated dynamically by DataTable */}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <StaffFooter />
    </>
  );
};

export default StaffLeave;
