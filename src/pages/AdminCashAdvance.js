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

  

const MySwal = withReactContent(Swal);

const AdminCashAdvance = () => {
  const [cashAdvancesList, setCashAdvancesList] = useState([]);
  const [cashAdvances, setCashAdvances] = useState([]);
  const [employees, setEmployees] = useState([]);

  const formatMonthYear = (month, year) => {
    const monthNames = [
      "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"
    ];
    const monthName = monthNames[month - 1]; // Adjust because months are 0-indexed
    return `${monthName}, ${year}`;
  };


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
              cardNumber: employee.cardNumber,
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

  const showCashAdvanceLoggerSwal = async () => {
    let employeeID = "";
    let firstName = "";
    let lastName = "";
    let cardNumber = "";
    let deductionDate = new Date().toISOString().split("T")[0].slice(0, 7); // Default to the current month and year (YYYY-MM)
    let deductionAmount = "";
    let deductionPeriod = "1st period"; // Default to 1st period
    let status = "For Approval";
    const fixedDeductionTime = "08:00"; // Fixed time for deduction (8 AM)

    MySwal.fire({
      title: "Log Cash Advance",
      html: `
        <div class="swal-input-container">
          <label class="swal-label" for="employee-select">Select Employee</label>
          <select id="employee-select" class="swal-input">
            <option value="">Select Employee</option>
            ${employees
              .map(
                (employee) =>
                  `<option value="${employee.id}" data-firstname="${employee.firstName}" data-lastname="${employee.lastName}">${employee.name} (${employee.cardNumber})</option>`
              )
              .join("")}
          </select>
          <label class="swal-label" for="deduction-date">Deduction Date</label>
          <input id="deduction-date" class="swal-input" type="month" value="${deductionDate}">
          <label class="swal-label" for="deduction-period">Period</label>
          <select id="deduction-period" class="swal-input">
            <option value="1st period">1st Period</option>
            <option value="2nd period">2nd Period</option>
          </select>
          <label class="swal-label" for="deduction-amount">Amount</label>
          <input id="deduction-amount" class="swal-input" type="number" value="${deductionAmount}">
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
      showCancelButton: true,
      confirmButtonText: "Save",
      didOpen: () => {
        const employeeSelect = document.getElementById("employee-select");
        const dateInput = document.getElementById("deduction-date");
        const periodSelect = document.getElementById("deduction-period");
        const amountInput = document.getElementById("deduction-amount");

        // Event listeners to capture user input
        employeeSelect.addEventListener("change", (e) => {
          employeeID = e.target.value;
          firstName = e.target.selectedOptions[0]?.dataset.firstname || "";
          lastName = e.target.selectedOptions[0]?.dataset.lastname || "";

        });

        dateInput.addEventListener("change", (e) => {
          deductionDate = e.target.value;
        });

        periodSelect.addEventListener("change", (e) => {
          deductionPeriod = e.target.value;
        });

        amountInput.addEventListener("change", (e) => {
          deductionAmount = e.target.value;
        });
      },
      preConfirm: () => {
        return {
          employeeID,
          firstName,
          lastName,
          deductionDate,
          deductionAmount,
          deductionPeriod,
          status,
          cardNumber,
        };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        const {
          employeeID,
          firstName,
          lastName,
          deductionDate,
          deductionAmount,
          deductionPeriod,

        } = result.value;

        if (!employeeID || !deductionAmount || !deductionPeriod) {
          Swal.fire("Error", "Please fill in all fields.", "error");
          return;
        }

        // Format Deduction Date to MM-YYYY
        const deductionMonth = new Date(deductionDate).getMonth() + 1;
        const deductionYear = new Date(deductionDate).getFullYear();
        const deductionFormatted = `${deductionMonth < 10 ? "0" : ""}${deductionMonth}-${deductionYear}`;
        const deductionTimestamp = new Date(`${deductionDate}-01T${fixedDeductionTime}`).getTime() / 1000;

        const newKey = push(ref(database, "CashAdvanceData")).key;

        try {
          await set(ref(database, `CashAdvanceData/${newKey}`), {
            employeeID,
            firstName,
            lastName,
            DeductionDate: deductionDate,
            DeductionMonth: deductionMonth,
            DeductionYear: deductionYear,
            DeductionFormatted: deductionFormatted,
            DeductionTime: fixedDeductionTime,
            DeductionTimeStamp: deductionTimestamp,
            DeductionUnixTimeStamp: deductionTimestamp,
            DateOfSubmission: new Date().toISOString(),
            Status: "For Approval",
            DeductionAmount: deductionAmount,
            DeductionPeriod: deductionPeriod,
          });

          Swal.fire("Added!", "Cash advance has been logged successfully.", "success");
        } catch (error) {
          console.error("Error logging cash advance:", error);
          Swal.fire("Error", "Failed to log cash advance.", "error");
        }
      }
    });
  };


  // const deleteCashAdvance = async (key) => {
  //   try {
  //     // Show SweetAlert confirmation
  //     const result = await Swal.fire({
  //       title: "Are you sure?",
  //       text: "You won't be able to revert this action!",
  //       icon: "warning",
  //       showCancelButton: true,
  //       allowOutsideClick: false,
  //       confirmButtonColor: "#3085d6",
  //       cancelButtonColor: "#d33",
  //       confirmButtonText: "Yes, delete it!",
  //     });
  
  //     if (result.isConfirmed) {
  //       await remove(ref(database, `CashAdvanceData/${key}`));
  //       Swal.fire("Deleted!", "The cash advance record has been deleted.", "success");
  //     }
  //   } catch (error) {
  //     console.error("Error deleting cash advance:", error);
  //     Swal.fire("Error", "Failed to delete the cash advance record.", "error");
  //   }
  // };

  useEffect(() => {
    // Fetch cash advances from Firebase
    const cashAdvanceRef = ref(database, "CashAdvanceData");
    const unsubscribe = onValue(cashAdvanceRef, (snapshot) => {
      const data = snapshot.val();
      console.log("Fetched data from Firebase:", data); // Log the entire data

      if (data) {
        const loadedCashAdvances = Object.entries(data).map(([key, value]) => ({
          key,
          ...value,
        }));
        console.log("Loaded cash advances:", loadedCashAdvances); // Debugging log
        setCashAdvances(loadedCashAdvances);
      } else {
        setCashAdvances([]);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []); 


   useEffect(() => {
    if (cashAdvances.length > 0) {
      const table = new DataTable("#cashadvance-table", {
        data: {
          headings: [
            "Date (MM-YYYY)",
            "Employee ID",
            "Name",
            "Amount",
            "Period",
            "Status",
            "Action",
          ],
          data: cashAdvances.map((advance) => [
            formatMonthYear(advance.DeductionMonth, advance.DeductionYear), // Format the month and year
            advance.employeeID || "N/A", // Default value fallback
            `${advance.firstName || "Unknown"} ${advance.lastName || "Unknown"}`, // Default value fallback
            `₱${Number(advance.DeductionAmount || "0").toLocaleString()}`, // Default value fallback
            advance.DeductionPeriod || "N/A", // Default value fallback
            `<small class="badge ${
              advance.Status === "For Approval"
                ? "badge-warning"
                : advance.Status === "Disapproved"
                ? "badge-danger"
                : "badge-success"
            }">${advance.Status || "N/A"}</small>`,
            ` 
              ${
                advance.Status === "For Approval"
                  ? `<button onclick="window.updateStatusToApproved('${advance.key}')" class="btn btn-success btn-sm"><i class="fas fa-check"></i> Approve</button>
                     <button onclick="window.updateStatusToDisapproved('${advance.key}')" class="btn btn-warning btn-sm"><i class="fas fa-ban"></i> Disapprove</button>`
                  : ""
              }
             
            `,
          ]),
        },
        perPage: 10,
      });

      // NOTE THIS IS TO DELETE DATA:
      // <button onclick="window.deleteCashAdvance('${advance.key}')" class="btn btn-danger btn-sm"><i class="fas fa-trash"></i> Delete</button>
      

      window.updateStatusToApproved = updateStatusToApproved;
      // window.deleteCashAdvance = deleteCashAdvance;
      window.updateStatusToDisapproved = updateStatusToDisapproved;

      return () => {
        table.destroy();
      };
    }
  }, [cashAdvances]); // This useEffect runs when cashAdvances state changes

  const updateStatusToApproved = async (key) => {
    try {
      // Show SweetAlert confirmation
      const result = await Swal.fire({
        title: "Approve Cash Advance?",
        text: "Are you sure you want to approve this cash advance?",
        icon: "question",
        showCancelButton: true,
        allowOutsideClick: false,
        confirmButtonText: "Yes, approve it!",
        cancelButtonText: "No, cancel",
      });
  
      if (result.isConfirmed) {
        await set(ref(database, `CashAdvanceData/${key}/Status`), "Approved");
        Swal.fire("Approved!", "Cash advance has been approved.", "success");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire("Error", "Failed to approve cash advance.", "error");
    }
  };
  
  const updateStatusToDisapproved = async (key) => {
    try {
      // Show SweetAlert confirmation
      const result = await Swal.fire({
        title: "Disapprove Cash Advance?",
        text: "Are you sure you want to disapprove this cash advance?",
        icon: "warning",
        showCancelButton: true,
        allowOutsideClick: false,
        confirmButtonText: "Yes, disapprove it!",
        cancelButtonText: "No, cancel",
      });
  
      if (result.isConfirmed) {
        await set(ref(database, `CashAdvanceData/${key}/Status`), "Disapproved");
        Swal.fire("Disapproved!", "Cash advance has been disapproved.", "success");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      Swal.fire("Error", "Failed to disapprove cash advance.", "error");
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
                <h1 className="m-0">Cash Advance</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Cash Advance</li>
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
                      onClick={showCashAdvanceLoggerSwal}
                    >
                      <i class="fas fa-plus"></i> Log Cash Advance
                    </button>
                  </div>
                  <div className="card-body">
                  <div className="table-responsive">
                    <table
                      className="table table-bordered"
                      id="cashadvance-table"
                    >
                      <thead>
                        <tr>
                          <th>Date (MM-YYYY)</th>
                          <th>Employee ID</th>
                          <th>Name</th>
                          <th>Deduction Date</th>
                          <th>Amount</th>
                          <th>Period</th>
                          <th>Status</th>
                          <th>Action</th>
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

export default AdminCashAdvance;
