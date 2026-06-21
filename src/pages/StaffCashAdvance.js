import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { ref, push, set, remove, onValue, database, get} from "../services/FirebaseService";
import StaffNavBar from "../staffcomponents/StaffNavBar";
import StaffFooter from "./StaffFooter";
import { DataTable } from "simple-datatables";
import "./Swal.css";
import { getAuth, onAuthStateChanged } from "firebase/auth"; // Assuming you have Firebase Authentication set up
import { NavLink, useNavigate, useLocation } from "react-router-dom";
const MySwal = withReactContent(Swal);

const StaffCashAdvance = () => {
  const auth = getAuth();
  const [employee, setEmployee] = useState(null);
  const [cashAdvances, setCashAdvances] = useState([]);
  const [userEmail, setUserEmail] = useState(null);  // User email to be fetched from Firebase Auth
  const navigate = useNavigate();
  // Format Month-Year
  const formatMonthYear = (month, year) => {
    const monthNames = [
      "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"
    ];
    const monthName = monthNames[month - 1];
    return `${monthName}, ${year}`;
  };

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
            ([, data]) => data.gmail === userEmail
          );

          if (employeeData) {
            const [key, data] = employeeData;
            setEmployee({ EmployeeKey: key, ...data });
          }
        }
      });
    }
  }, [userEmail]);

  // Show SweetAlert to log Cash Advance
  const showCashAdvanceLoggerSwal = async () => {
    let deductionDate = new Date().toISOString().split("T")[0].slice(0, 7);
    let deductionAmount = "";
    let deductionPeriod = "1st period";
    let status = "For Approval";

    MySwal.fire({
      title: "Log Cash Advance",
      html: `
        <div class="swal-input-container">
          <label for="deduction-date">Deduction Date</label>
          <input id="deduction-date" class="swal-input" type="month" value="${deductionDate}">
          <label for="deduction-period">Period</label>
          <select id="deduction-period" class="swal-input">
            <option value="1st period">1st Period</option>
            <option value="2nd period">2nd Period</option>
          </select>
          <label for="deduction-amount">Amount</label>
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
      didOpen: () => {
        const dateInput = document.getElementById("deduction-date");
        const periodSelect = document.getElementById("deduction-period");
        const amountInput = document.getElementById("deduction-amount");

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
        return { deductionDate, deductionAmount, deductionPeriod, status };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { deductionDate, deductionAmount, deductionPeriod, status } = result.value;

        if (!deductionAmount || !deductionPeriod) {
          Swal.fire("Error", "Please fill in all fields.", "error");
          return;
        }

        const deductionMonth = new Date(deductionDate).getMonth() + 1;
        const deductionYear = new Date(deductionDate).getFullYear();
        const deductionFormatted = `${deductionMonth < 10 ? "0" : ""}${deductionMonth}-${deductionYear}`;
        const deductionTimestamp = new Date(`${deductionDate}-01T08:00:00`).getTime() / 1000;

        const newKey = push(ref(database, "CashAdvanceData")).key;

        try {
          await set(ref(database, `CashAdvanceData/${newKey}`), {
            employeeID: employee.EmployeeKey,
            DeductionDate: deductionDate,
            DeductionMonth: deductionMonth,
            DeductionYear: deductionYear,
            DeductionFormatted: deductionFormatted,
            DeductionTimeStamp: deductionTimestamp,
            DeductionUnixTimeStamp: deductionTimestamp,
            Status: status,
            DeductionAmount: deductionAmount,
            DeductionPeriod: deductionPeriod,
            firstName:employee.firstname,
            lastName: employee.lastname,
          });

          Swal.fire("Added!", "Cash advance has been logged successfully.", "success");
        } catch (error) {
          console.error("Error logging cash advance:", error);
          Swal.fire("Error", "Failed to log cash advance.", "error");
        }
      }
    });
  };

  // Fetch and display cash advances for the logged-in employee
  useEffect(() => {
    if (employee) {
      const cashAdvanceRef = ref(database, "CashAdvanceData");
      const unsubscribe = onValue(cashAdvanceRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const filteredData = Object.entries(data)
            .filter(([key, value]) => value.employeeID === employee.EmployeeKey)
            .map(([key, value]) => ({ ...value, key }));

          setCashAdvances(filteredData);
        } else {
          setCashAdvances([]);
        }
      });

      return () => {
        unsubscribe();
      };
    }
  }, [employee]);

  // Handle Cash Advance Deletion
  const deleteCashAdvance = async (key) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this action!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    });

    if (result.isConfirmed) {
      try {
        await remove(ref(database, `CashAdvanceData/${key}`));
        Swal.fire("Deleted!", "The cash advance record has been deleted.", "success");
      } catch (error) {
        console.error("Error deleting cash advance:", error);
        Swal.fire("Error", "Failed to delete cash advance.", "error");
      }
    }
  };

  // Handle table setup when data changes
  useEffect(() => {
    if (cashAdvances.length > 0) {
      const table = new DataTable("#cashadvance-table", {
        data: {
          headings: [
            "Date (MM-YYYY)",
            "Amount",
            "Period",
            "Status",
            "Action",
          ],
          data: cashAdvances.map((advance) => [
            formatMonthYear(advance.DeductionMonth, advance.DeductionYear),
            advance.DeductionAmount || "0",
            advance.DeductionPeriod || "N/A",
            `<small class="badge ${
              advance.Status === "For Approval" ? "badge-warning" : advance.Status === "Disapproved" ? "badge-danger" : "badge-success"
            }">${advance.Status || "N/A"}</small>`,
            // Only show "Delete" if the status is "For Approval"
            advance.Status === "For Approval" ? `
              <button onclick="window.deleteCashAdvance('${advance.key}')" class="btn btn-danger btn-sm"><i class="fas fa-trash"></i> Delete</button>
            ` : "",
          ]),
        },
        perPage: 10,
      });

      window.deleteCashAdvance = deleteCashAdvance;

      return () => {
        table.destroy();
      };
    }
  }, [cashAdvances]);

  return (
    <>
      <StaffNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Cash Advance</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item"><a href="#">Home</a></li>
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
                    <button className="btn btn-success" onClick={showCashAdvanceLoggerSwal}>
                      <i className="fas fa-plus"></i> Request Cash Advance
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table className="table table-bordered" id="cashadvance-table">
                        <thead>
                          <tr>
                            <th>Date (MM-YYYY)</th>
                            <th>Amount</th>
                            <th>Period</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* Rows will be populated by DataTable dynamically */}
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

export default StaffCashAdvance;
