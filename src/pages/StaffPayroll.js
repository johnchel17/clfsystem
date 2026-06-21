import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { ref, get, database, onValue } from "../services/FirebaseService";
import StaffNavBar from "../staffcomponents/StaffNavBar";
import StaffFooter from "./StaffFooter";
import { DataTable } from "simple-datatables";
import "./Swal.css";
import GeneratePayrollPayslip from "./GeneratePayrollPayslip"; // Import the new component

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/FirebaseService"; // Firebase auth import
import { NavLink, useNavigate, useLocation } from "react-router-dom";

const MySwal = withReactContent(Swal);

const StaffPayroll = () => {
  const [payrollData, setPayrollData] = useState([]);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [userEmail, setUserEmail] = useState(null);
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true); // For loading state
  const [error, setError] = useState(null); // For error state
  const [showPayslip, setShowPayslip] = useState(false); // State to toggle payslip visibility
  const navigate = useNavigate();

  // Fetch logged-in user's email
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

              console.log(userEmail)

              const employeesRef = ref(database, "EmployeesData");
              onValue(employeesRef, (snapshot) => {
                if (snapshot.exists()) {
                  const employees = snapshot.val();
                  const employeeData = Object.entries(employees).find(
                    ([, data]) => data.gmail === userEmail
                  );
        
                  if (employeeData) {
                    const [key, data] = employeeData;
                    setEmployeeData({ EmployeeKey: key, ...data });
                    console.log(employeeData)
                  }
                } else {
                  setError("Employee data not found");
                }
              });

              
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
            setEmployeeData({ EmployeeKey: key, ...data });
          }
        } else {
          setError("Employee data not found");
        }
      });
    }
  }, [userEmail]);

  // Fetch payroll data
  useEffect(() => {
    const payrollDataRef = ref(database, "PayrollData");

    const fetchPayrollData = async () => {
      setLoading(true);
      try {
        const snapshot = await get(payrollDataRef);
        const data = snapshot.val();

        if (data) {
          const payrolls = Object.entries(data).map(([key, value]) => ({
            id: key,
            ...value.Details,
          }));
          setPayrollData(payrolls);
        } else {
          setError("No payroll data available");
        }
      } catch (error) {
        setError("Error fetching payroll data");
      } finally {
        setLoading(false);
      }
    };

    fetchPayrollData();
  }, []);

  // Handle "View Payslip" button click
    const viewPayslip = async (payrollId) => {


      const payrollRef = ref(database, `PayrollData/${payrollId}`);
      const snapshot = await get(payrollRef);
      const payroll = snapshot.val();
    
      if (payroll) {
        // Extracting details of the payroll entry
        const payrollDetails = payroll.Details; // Details object that contains the metadata like generated date, period, etc.
    
        console.log(payroll.Details)
        // Now, check for the employee's specific payroll data
        const employeePayroll = Object.entries(payroll).find(
          ([key, value]) => key !== "Details" && key === employeeData?.EmployeeKey
        );
    
        if (employeePayroll) {
          const payrollDataForEmployee = employeePayroll[1]; // Extract the actual payroll data for the employee
          setSelectedPayroll({
            ...payrollDetails,
            ...payrollDataForEmployee,
          });
  
  
  
          setShowPayslip(true); // Set the flag to show GeneratePayrollPayslip component
        } else {
          MySwal.fire({
            title: "No Payroll Data Found",
            text: "No payroll data found for this employee in the selected period.",
            icon: "error",
          });
        }
      }


  };
  
  
  

  // Initialize the DataTable once payroll data is available
  useEffect(() => {
    window.viewPayslip = viewPayslip;

    if (!loading && payrollData.length > 0) {
      const table = new DataTable("#payroll-table", {
        data: {
          headings: [
            "Payroll ID",
            "Payroll Month",
            "Payroll Year",
            "Payroll Period",
            "Generated Date",
            "Action",
          ],
          data: payrollData.map((payroll) => [
            `<p>${payroll.id}</p>`,
            `<p>${payroll.PayrollMonth || "N/A"}</p>`,
            `<p>${payroll.PayrollYear || "N/A"}</p>`,
            `<p>${payroll.PayrollPeriod || "N/A"}</p>`,
            `<p>${payroll.DateGenerated || "N/A"}</p>`,
            ` 
              <button onclick="viewPayslip('${payroll.id}')" class="btn btn-primary">
                <i class="fas fa-eye"></i> View
              </button>
            `,
          ]),
        },
        perPage: 10,
      });

      return () => {
        table.destroy();
      };
    }
  }, [payrollData, loading]);

  return (
    <>
      <StaffNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Payroll</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Payroll</li>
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
                    <h3>Generated Payroll</h3>
                  </div>
                  <div className="card-body">
                    {loading ? (
                      <p>Loading payroll data...</p>
                    ) : error ? (
                      <p className="text-danger">{error}</p>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-bordered" id="payroll-table">
                          <thead>
                            <tr>
                              <th>Payroll ID</th>
                              <th>Payroll Month</th>
                              <th>Payroll Year</th>
                              <th>Payroll Period</th>
                              <th>Generated Date</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody></tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-md-12">
                <div className="card">
                  <div className="card-body">
                  {showPayslip && selectedPayroll && (
          <GeneratePayrollPayslip selectedPayroll={selectedPayroll} />
        )}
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

export default StaffPayroll;
