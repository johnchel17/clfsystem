import React, { useRef } from "react";

const GeneratePayrollPayslip = ({ selectedPayroll }) => {
  const printRef = useRef(null);

  if (!selectedPayroll) {
    return <div>No payroll data to display</div>;
  }

  const handlePrint = () => {
    const printContent = printRef.current.innerHTML;
    const originalContent = document.body.innerHTML;

    document.body.innerHTML = printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload(); // Reload page to restore UI
  };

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
        onMouseOver={(e) => (e.target.style.backgroundColor = styles.buttonHover.backgroundColor)}
        onMouseOut={(e) => (e.target.style.backgroundColor = styles.button.backgroundColor)}
      >
        <i className="fas fa-print"></i> Print Payslip
      </button>

      <div ref={printRef}>
        <div style={styles.logoContainer}>
          <img
            src="/assets/img/logo512.png"
            alt="Company Logo"
            style={styles.logo}
          />
          <h2>Christ Life Academy</h2>
          <h3>Foundation Inc.</h3>
          <h5>Block 56 Lot 2&3 Bautista Property Area D Zone 7, Dasmariñas, 4114</h5>
        </div>
        <p></p>
        <p></p>
        <p></p>
        <p></p>
        <p><strong>Name:</strong> {selectedPayroll.employeeName || "N/A"}</p>
        <p><strong>Position:</strong> {selectedPayroll.position || "N/A"}</p>
        <p><strong>Generated On:</strong> {selectedPayroll.DateGenerated || "N/A"}</p>
        <p><strong>Payroll Month:</strong> {selectedPayroll.PayrollMonth || "N/A"}</p>
        <p><strong>Period:</strong> {selectedPayroll.PayrollPeriod || "N/A"}</p>
        <p><strong>Coverage:</strong> {selectedPayroll.PayrollStartandDate || "N/A"}</p>

        <div>
          <p><strong>Rate per hr/s:</strong> ₱{selectedPayroll.hourly ? Number(selectedPayroll.hourly).toLocaleString() : "N/A"}</p>
          <p><strong>Rendered Hours:</strong> {selectedPayroll.renderedHours || "N/A"} Hr/s</p>
          
          <p><strong>Gross Pay:</strong> ₱{selectedPayroll.grossPay ? Number(selectedPayroll.grossPay).toLocaleString() : "0.00"}</p>

          <p><strong>Deductions:</strong></p>
          <ul>
            <li>SSS: ₱{selectedPayroll.deductions?.SSS ? Number(selectedPayroll.deductions?.SSS).toLocaleString() : "0.00"}</li>
            <li>PagIbig: ₱{selectedPayroll.deductions?.PagIbig ? Number(selectedPayroll.deductions?.PagIbig).toLocaleString() : "0.00"}</li>
            <li>PhilHealth: ₱{selectedPayroll.deductions?.PhilHealth ? Number(selectedPayroll.deductions?.PhilHealth).toLocaleString() : "0.00"}</li>
            <li>Cash Advance: ₱{selectedPayroll.deductions?.CashAdvance ? Number(selectedPayroll.deductions?.CashAdvance).toLocaleString() : "0.00"}</li>
          </ul>

          <p><strong>Net Pay:</strong> ₱{selectedPayroll.netPay ? Number(selectedPayroll.netPay).toLocaleString() : "0.00"}</p>
        </div>

        <div style={styles.subheader}>
          <p>Thank you for your hard work!</p>
        </div>
      </div>
    </div>
  );
};

export default GeneratePayrollPayslip;
