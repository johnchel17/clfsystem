import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";



import {
  ref,
  set,
  get,
  database,
  remove,
  onValue,
} from "../services/FirebaseService"; // Correct import
import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";
import { DataTable } from "simple-datatables"; // Import DataTable for table styling
import "./Swal.css";
import GeneratePayrollTable from "./GeneratePayrollTable";


  import { auth } from "../services/FirebaseService";

  import { useNavigate } from "react-router-dom";

  


const MySwal = withReactContent(Swal);


const AdminPayroll = () => {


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


  const [gpayrollData, gsetPayrollData] = useState([]);

  const [selectedPayroll, setSelectedPayroll] = useState(null); // Store selected payroll data

  useEffect(() => {
    const gpayrollDataRef = ref(database, "PayrollData");
  
    const unsubscribeGpay = onValue(gpayrollDataRef, (snapshot) => {
      const data = snapshot.val();
  
      if (data) {
        const loadedPayrolls = Object.entries(data).map(([key, value]) => {
          const employees = Object.entries(value)
            .filter(([empKey]) => empKey !== "Details") // Exclude 'Details'
            .map(([empKey, empValue]) => ({
              id: empKey,
              ...empValue,
            }));
  
          return {
            id: key,
            details: value.Details || {}, // Payroll Details
            employees, // Employee List
          };
        });
  
        gsetPayrollData(loadedPayrolls);
      }
    });
  
    return () => unsubscribeGpay();
  }, []);
  


  useEffect(() => {
    // Define global functions to handle actions
    window.viewPayroll = (id) => {
      console.log("Selected Payroll ID:", id);
    
      const selected = gpayrollData.find((payroll) => payroll.id === id);
    
      if (selected) {
        console.log("Selected Payroll Data:", selected);
        setSelectedPayroll(selected); // Store full payroll data including employees
      } else {
        console.error("Payroll not found!");
      }
    };


   window.deletePayroll = (id) => {
  console.log("Delete payroll for:", id);
  
  // Show confirmation dialog using Swal
  Swal.fire({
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
        // Proceed with deleting the payroll record
        // Replace the following with the actual delete logic, e.g., remove from Firebase
        await remove(ref(database, `PayrollData/${id}`));  // Assuming the payroll is stored in Firebase under the 'Payroll' path

        // Show success message
        Swal.fire("Deleted!", "The payroll record has been deleted.", "success");

        // Optionally, refresh the data to reflect changes (could be useful if you're fetching payroll data after deletion)
        gsetPayrollData(gpayrollData.filter((payroll) => payroll.id !== id));

      } catch (error) {
        console.error("Error deleting payroll:", error);
        Swal.fire("Error", "Failed to delete the payroll record.", "error");
      }
    }
  });
};


    if (gpayrollData.length > 0) {
      const table = new DataTable("#payroll-table", {
        data: {
          headings: [
            "Payroll ID",
            "Payroll Month",
            "Payroll Year",
            "Payroll Date",
            "Payroll Period",
            "Generated Date",
            "Action",
          ],
          data: gpayrollData.map((payroll) => [
            `<p>${payroll.id}</p>`,
            `<p>${payroll.details.PayrollMonth || "N/A"}</p>`,
            `<p>${payroll.details.PayrollYear || "N/A"}</p>`,
            `<p>${payroll.details.PayrollStartandDate || "N/A"}</p>`,
            `<p>${payroll.details.PayrollPeriod || "N/A"}</p>`,
            `<p>${payroll.details.DateGenerated || "N/A"}</p>`,
            `
              <button onclick="window.viewPayroll('${payroll.id}')" class="btn btn-primary">
                <i class="fas fa-eye"></i> View
              </button>
              <button onclick="window.deletePayroll('${payroll.id}')" class="btn btn-danger">
                <i class="fas fa-trash"></i> Delete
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
  }, [gpayrollData]);






const generatePayroll = async (payrollYear, payrollMonth, period) => {
  const startDate = period === "1st period" ? 1 : 16;
  const endDate =
    period === "1st period"
      ? 15
      : new Date(payrollYear, payrollMonth, 0).getDate();



  // Fetch attendance data from Firebase
  const attendanceSnapshot = await get(ref(database, "Attendance"));
  const attendanceData = attendanceSnapshot.val();

  // Fetch employee data
  const employeeSnapshot = await get(ref(database, "EmployeesData"));
  const employeesData = employeeSnapshot.val();

  // Fetch cash advance data
  const cashAdvanceSnapshot = await get(ref(database, "CashAdvanceData"));
  const cashAdvances = cashAdvanceSnapshot.val();

  // Fetch schedules data
  const schedulesSnapshot = await get(ref(database, "SchedulesData"));
  const schedulesData = schedulesSnapshot.val();

  // Iterate over each employee
  for (let employeeKey in employeesData) {
    const employee = employeesData[employeeKey];
    const employeeName = `${employee.firstname} ${employee.lastname}`;
    let renderedHours = 0;
    let totalDeductions = 0;
    let cashAdvanceAmount = 0;

    // Fetch the attendance logs for the employee
    for (let attendanceKey in attendanceData) {
      const attendance = attendanceData[attendanceKey];

      if (attendance.EmployeeKey === employeeKey) {
        const inDate = new Date(attendance.InFormatted.replace(" ", "T")); // Parse date correctly
        const outDate = new Date(attendance.OutFormatted.replace(" ", "T"));

        // Check if attendance is within the selected month, year, and period
        if (
          inDate.getMonth() + 1 === payrollMonth &&  // +1 because getMonth() is zero-based
          inDate.getFullYear() === parseInt(payrollYear)
        ) {
          if (inDate.getDate() >= startDate && inDate.getDate() <= endDate) {
            // Fetch the employee's schedule
            const schedule = schedulesData[employee.scheduleId];
            if (!schedule) {
              continue; // Skip if schedule is not found
            }

            const scheduledInTime = new Date(
              `${inDate.toDateString()} ${schedule.timeIn}`
            );
            const scheduledOutTime = new Date(
              `${outDate.toDateString()} ${schedule.timeOut}`
            );

            // Calculate the worked hours based on the attendance log
            const workedInTime = inDate;

       
            const workedOutTime = outDate;
  
            // If the worked time exceeds the scheduled time, count the difference
            const diffInMs = workedOutTime - workedInTime;
            const workedHours = diffInMs / (1000 * 60 * 60); // Convert ms to hours
  
            console.log(workedHours)

            // Ensure rendered hours is within the scheduled range
            let correctedWorkedHours = workedHours;
            if (workedInTime < scheduledInTime.getTime()) {
              correctedWorkedHours -=
                (scheduledInTime.getTime() - workedInTime) / (1000 * 60 * 60); // Deduct early in time
            }
            if (workedOutTime > scheduledOutTime.getTime()) {
              correctedWorkedHours -=
                (workedOutTime - scheduledOutTime.getTime()) / (1000 * 60 * 60); // Deduct overtime
            }

            // Ensure worked hours is not negative
            correctedWorkedHours = Math.max(correctedWorkedHours, 0);

            console.log("corrected:"+correctedWorkedHours)

            // Add the corrected hours to the rendered hours
            renderedHours += correctedWorkedHours;
          }
        }
      }
    }

    // Apply cash advance deductions
    for (let caKey in cashAdvances) {
      const cashAdvance = cashAdvances[caKey];
      const advanceMonthYear = cashAdvance.DeductionFormatted.split("-");

      if (
        advanceMonthYear[0] === payrollMonth.toString().padStart(2, "0") &&
        advanceMonthYear[1] === payrollYear.toString()
      ) {
        if (
          cashAdvance.employeeID === employeeKey &&
          cashAdvance.DeductionPeriod === period
        ) {
          cashAdvanceAmount = parseFloat(cashAdvance.DeductionAmount);
          totalDeductions += cashAdvanceAmount;
        }
      }
    }

    // Get position data for deductions (SSS, PhilHealth, PagIBIG)
    const position = await get(
      ref(database, `PositionData/${employee.positionId}`)
    );
    const positionData = position.val();

    const sssDeduction = parseFloat(positionData.poscontsss) / 2;
    const philHealthDeduction = parseFloat(positionData.poscontphil) / 2;
    const pagIbigDeduction = parseFloat(positionData.poscontpag) / 2;

    // Calculate total deductions
    totalDeductions += sssDeduction + philHealthDeduction + pagIbigDeduction;

    // Calculate gross pay and net pay
    const hourlyRate = parseFloat(positionData.poshourly);
    const grossPay = renderedHours * hourlyRate;
    const netPay = grossPay - totalDeductions;

    const iniPayRef = ref(
      database,
      `PayrollData/Payroll_${payrollYear}_${payrollMonth}_${period}/Details/`
    );

    const payrollStartDate = new Date(
      payrollYear,
      payrollMonth - 1,
      startDate
    );
    const payrollEndDate = new Date(payrollYear, payrollMonth - 1, endDate);

    const periodMonth = new Date(
      payrollYear,
      payrollMonth - 1
    ).toLocaleString("en-US", { month: "long" });

    const iniPayRefData = {
      PayrollStartandDate: `${payrollStartDate.toLocaleString("en-US", {
        month: "long",
      })} ${startDate}, ${payrollYear} - ${payrollEndDate.toLocaleString(
        "en-US",
        { month: "long" }
      )} ${endDate}, ${payrollYear}`,
      DateGenerated: new Date().toLocaleDateString("en-US"),
      PayrollPeriod: period,
      PayrollMonth: periodMonth, // Now it will be "March" instead of a number
      PayrollYear: payrollYear,
    };
    await set(iniPayRef, iniPayRefData);

    // Save payroll data to Firebase
    const payrollRef = ref(
      database,
      `PayrollData/Payroll_${payrollYear}_${payrollMonth}_${period}/${employeeKey}`
    );
    const payrollData = {
      employeeName: employeeName,
      renderedHours: renderedHours.toFixed(2),
      grossPay: grossPay.toFixed(2),
      deductions: {
        SSS: sssDeduction.toFixed(2),
        PagIbig: pagIbigDeduction.toFixed(2),
        PhilHealth: philHealthDeduction.toFixed(2),
        CashAdvance: cashAdvanceAmount.toFixed(2),
        Total: totalDeductions.toFixed(2),
      },
      netPay: netPay.toFixed(2),
      period: period,
      hourly: hourlyRate,
      position: positionData.postitle,
      month: payrollMonth,
      year: payrollYear,
    };

    await set(payrollRef, payrollData);
  }

  Swal.fire({
    title: "Payroll Generation",
    text: "Payroll for the selected period has been generated successfully!",
    icon: "success",
  });
};

  

  const showPayrollForm = () => {
    MySwal.fire({
      title: "Select Month, Year, and Period of Payroll",
      html: ` 
       <div style="display: flex; flex-direction: column; align-items: center;">
        <label for="employee-select">Year and Month</label>
        <input type="month" id="monthYear" class="swal-input" required />
        <label for="employee-select">Period</label>
        <select id="period" class="swal-input" required>
          <option value="1st period">1st Period (1-15)</option>
          <option value="2nd period">2nd Period (16-end)</option>
        </select>

       </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Generate Payroll",
      showLoaderOnConfirm: true,
      allowOutsideClick: false,
      preConfirm: () => {
        const monthYear = document.getElementById("monthYear").value;
        const period = document.getElementById("period").value;

        if (!monthYear || !period) {
          MySwal.showValidationMessage(
            "Please select both month/year and period"
          );
        }
        return { monthYear, period };
      },
    }).then((result) => {
      if (result.isConfirmed) {
        // Ensure user confirmed
        const { monthYear, period } = result.value;
        const [year, month] = monthYear.split("-");
        generatePayroll(year, parseInt(month), period);
      }
    });
  };

  return (
    <>
      <AdminNavBar />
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
                    <button
                      className="btn btn-success"
                      onClick={showPayrollForm}
                    >
                      + Generate Payroll
                    </button>
                  </div>
                  <div className="card-body">
                  <div className="table-responsive">
                    <table className="table table-bordered" id="payroll-table">
                      <thead>
                        <tr>
                          <th>Payroll ID</th>
                          <th>Payroll Date</th>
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

              <div className="col-md-12">
                <div className="card">
                  <div className="card-body" id="DisplayGeneratedPayroll">
                  <div className="table-responsive">
                  {selectedPayroll && <GeneratePayrollTable selectedPayroll={selectedPayroll} />}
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

export default AdminPayroll;
