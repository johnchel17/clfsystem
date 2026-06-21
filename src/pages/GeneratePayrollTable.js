import React, { useRef } from "react";

const GeneratePayrollTable = ({ selectedPayroll }) => {
  const printRef = useRef(null);

  if (!selectedPayroll) return <p>Select a payroll to view details.</p>;

  const handlePrint = () => {
    const printContent = printRef.current.innerHTML;
    const originalContent = document.body.innerHTML;

    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload(); // Reload page to restore UI
  };

  const { employees, details } = selectedPayroll;

  const totalNetPay = employees.reduce(
    (sum, emp) => sum + parseFloat(emp.netPay || 0),
    0
  );
  const totalDeductions = employees.reduce(
    (sum, emp) => sum + parseFloat(emp.deductions?.Total || 0),
    0
  );

  const styles = {
    container: {
      margin: '20px',
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#333',
    },
    button: {
      backgroundColor: '#007bff',
      color: '#fff',
      border: 'none',
      padding: '10px 15px',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '16px',
      marginBottom: '20px',
    },
    buttonHover: {
      backgroundColor: '#0056b3',
    },
    header: {
      textAlign: 'center',
      fontSize: '24px',
      marginBottom: '10px',
      color: '#444',
    },
    subheader: {
      textAlign: 'center',
      fontSize: '20px',
      marginTop: '20px',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      marginTop: '20px',
    },
    th: {
      border: '1px solid #ddd',
      padding: '10px',
      backgroundColor: '#f4f4f4',
      textAlign: 'left',
    },
    td: {
      border: '1px solid #ddd',
      padding: '8px',
      textAlign: 'left',
    },
    totalRow: {
      fontWeight: 'bold',
    },
    logoContainer: {
      textAlign: 'center', // Centers the logo
      marginBottom: '10px', // Adds space below the logo
    },
    logo: {
      width: '100px', // Sets a size for the logo
      marginBottom: '10px', // Adds space below the logo
    },
  };

  return (
    <div style={styles.container}>
      <button 
        onClick={handlePrint} 
        style={styles.button}
        onMouseOver={(e) => e.target.style.backgroundColor = styles.buttonHover.backgroundColor}
        onMouseOut={(e) => e.target.style.backgroundColor = styles.button.backgroundColor}
      >  
        <i class="fas fa-print"></i>  Print Payroll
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
          <h5>Block 56 Lot 2&3 Bautista Property Area D Zone 7, Dasmariñas, 4114</h5>
        </div>
        <p>
          <strong>Generated On:</strong> {details.DateGenerated}
        </p>
        <p>
          <strong>Payroll Month:</strong> {details.PayrollMonth}
        </p>
        <p>
          <strong>Period:</strong> {details.PayrollPeriod}
        </p>
        <p>
          <strong>Coverage:</strong> {details.PayrollStartandDate}
        </p>

        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Employee Name</th>
              <th style={styles.th}>Position</th>
              <th style={styles.th}>Rate per HR/s</th>
              <th style={styles.th}>Rendered HR/s</th>
              <th style={styles.th}>Gross Pay</th>
              <th style={styles.th}>SSS Deduction</th>
              <th style={styles.th}>PagIbig Deduction</th>
              <th style={styles.th}>PhilHealth Deduction</th>
              <th style={styles.th}>Cash Advance</th>
              <th style={styles.th}>Total Deduction</th>
              <th style={styles.th}>Net Pay</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee, index) => (
              <tr key={index}>
                <td style={styles.td}>{employee.employeeName}</td>
                <td style={styles.td}>{employee.position}</td>
                <td style={styles.td}>₱{Number(employee.hourly).toLocaleString()}</td>
                <td style={styles.td}>{employee.renderedHours} HR/s</td>
                <td style={styles.td}>₱{Number(employee.grossPay).toLocaleString()}</td>
                <td style={styles.td}>₱{employee.deductions?.SSS ? Number(employee.deductions?.SSS).toLocaleString() : "N/A"}</td>
                <td style={styles.td}>₱{employee.deductions?.PagIbig ? Number(employee.deductions?.PagIbig).toLocaleString() : "N/A"}</td>
                <td style={styles.td}>₱{employee.deductions?.PhilHealth ? Number(employee.deductions?.PhilHealth).toLocaleString() : "N/A"}</td>
                <td style={styles.td}>₱{employee.deductions?.CashAdvance ? Number(employee.deductions?.CashAdvance).toLocaleString() : "N/A"}</td>
                <td style={styles.td}>₱{employee.deductions?.Total ? Number(employee.deductions?.Total).toLocaleString() : "N/A"}</td>
                <td style={styles.td}>₱{Number(employee.netPay).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={styles.totalRow}>
              <th colSpan="9" style={styles.th}>Total</th>
              <th style={styles.td}>₱{Number(totalDeductions).toLocaleString()}</th>
              <th style={styles.td}>₱{Number(totalNetPay).toLocaleString()}</th>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default GeneratePayrollTable;
