import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { ref, set, get, push, database, remove, onValue } from "../services/FirebaseService";  // Correct import
import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";
import "./Swal.css";
import { DataTable } from "simple-datatables";
import { auth } from "../services/FirebaseService";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";  // Importing date-fns for date formatting

const MySwal = withReactContent(Swal);

const AdminLeave = () => {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [employees, setEmployees] = useState([]);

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
    // Fetch employees
    const fetchEmployees = async () => {
      try {
        const snapshot = await get(ref(database, "EmployeesData"));
        if (snapshot.exists()) {
          const employeeList = [];
          const data = snapshot.val();
          Object.keys(data).forEach((key) => {
            const employee = data[key];
            employeeList.push({
              id: key,
              name: `${employee.firstname} ${employee.lastname}`,
              firstName: employee.firstname,
              lastName: employee.lastname,
            });
          });
          setEmployees(employeeList);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };
    fetchEmployees();
  }, []);

  const showLeaveRequestSwal = async () => {
    let employeeID = "";
    let firstName = "";
    let lastName = "";
    let leaveStartDate = "";
    let leaveEndDate = "";
    let leaveReason = "";

    MySwal.fire({
      title: "Request Leave",
      html: `
        <div class="swal-input-container">
          <label class="swal-label" for="employee-select">Select Employee</label>
          <select id="employee-select" class="swal-input">
            <option value="">Select Employee</option>
            ${employees
              .map(
                (employee) =>
                  `<option value="${employee.id}" data-firstname="${employee.firstName}" data-lastname="${employee.lastName}">${employee.name}</option>`
              )
              .join("")}
          </select>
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
        const employeeSelect = document.getElementById("employee-select");
        const startDateInput = document.getElementById("leave-start-date");
        const endDateInput = document.getElementById("leave-end-date");
        const reasonInput = document.getElementById("leave-reason");

        // Event listeners to capture user input
        employeeSelect.addEventListener("change", (e) => {
          employeeID = e.target.value;
          firstName = e.target.selectedOptions[0]?.dataset.firstname || "";
          lastName = e.target.selectedOptions[0]?.dataset.lastname || "";
        });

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
        return {
          employeeID,
          firstName,
          lastName,
          leaveStartDate,
          leaveEndDate,
          leaveReason,
        };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        const {
          employeeID,
          firstName,
          lastName,
          leaveStartDate,
          leaveEndDate,
          leaveReason,
        } = result.value;

        if (!employeeID || !leaveStartDate || !leaveEndDate || !leaveReason) {
          Swal.fire("Error", "Please fill in all fields.", "error");
          return;
        }

        const newKey = push(ref(database, "LeaveRequests")).key;

        try {
          await set(ref(database, `LeaveRequests/${newKey}`), {
            employeeID,
            firstName,
            lastName,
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
    // Fetch leave requests from Firebase
    const leaveRequestsRef = ref(database, "LeaveRequests");
    const unsubscribe = onValue(leaveRequestsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const loadedLeaveRequests = Object.entries(data).map(([key, value]) => ({
          key,
          ...value,
        }));
        setLeaveRequests(loadedLeaveRequests);
      } else {
        setLeaveRequests([]);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (leaveRequests.length > 0) {
      const table = new DataTable("#leave-table", {
        data: {
          headings: [
            "Employee ID",
            "Name",
            "Leave Period",
            "Reason",
            "Status",
            "Action",
          ],
          data: leaveRequests.map((leave) => [
            leave.employeeID || "N/A",
            `${leave.firstName || "Unknown"} ${leave.lastName || "Unknown"}`,
            `${format(new Date(leave.leaveStartDate), "MMMM d, yyyy")} - ${format(new Date(leave.leaveEndDate), "MMMM d, yyyy")}`, // Formatted date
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
                ? `<button onclick="window.updateLeaveStatusToApproved('${leave.key}')" class="btn btn-success btn-sm"><i class="fas fa-check"></i> Approve</button>
                   <button onclick="window.updateLeaveStatusToDisapproved('${leave.key}')" class="btn btn-warning btn-sm"><i class="fas fa-ban"></i> Disapprove</button>`
                : ""}
            `,
          ]),
        },
        perPage: 10,
      });

      window.updateLeaveStatusToApproved = updateLeaveStatusToApproved;
      window.updateLeaveStatusToDisapproved = updateLeaveStatusToDisapproved;

      return () => {
        table.destroy();
      };
    }
  }, [leaveRequests]);

  const updateLeaveStatusToApproved = async (key) => {
    try {
      const result = await Swal.fire({
        title: "Approve Leave?",
        text: "Are you sure you want to approve this leave request?",
        icon: "question",
        showCancelButton: true,
        allowOutsideClick: false,
        confirmButtonText: "Yes, approve it!",
        cancelButtonText: "No, cancel",
      });

      if (result.isConfirmed) {
        await set(ref(database, `LeaveRequests/${key}/status`), "Approved");
        Swal.fire("Approved!", "Leave request has been approved.", "success");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire("Error", "Failed to approve leave request.", "error");
    }
  };

  const updateLeaveStatusToDisapproved = async (key) => {
    try {
      const result = await Swal.fire({
        title: "Disapprove Leave?",
        text: "Are you sure you want to disapprove this leave request?",
        icon: "warning",
        showCancelButton: true,
        allowOutsideClick: false,
        confirmButtonText: "Yes, disapprove it!",
        cancelButtonText: "No, cancel",
      });

      if (result.isConfirmed) {
        await set(ref(database, `LeaveRequests/${key}/status`), "Disapproved");
        Swal.fire("Disapproved!", "Leave request has been disapproved.", "success");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire("Error", "Failed to disapprove leave request.", "error");
    }
  };

  return (
    <>
      <AdminNavBar />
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
                      onClick={showLeaveRequestSwal}
                    >
                      <i class="fas fa-plus"></i> Log Leave Request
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
                            <th>Employee ID</th>
                            <th>Name</th>
                            <th>Leave Period</th>
                            <th>Reason</th>
                            <th>Status</th>
                            <th>Action</th>
                            <th>Remarks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* The rows are dynamically populated by the DataTable */}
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
      <AdminFooter />
    </>
  );
};

export default AdminLeave;
