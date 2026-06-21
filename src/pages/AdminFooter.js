import React from "react";

const currentYear = new Date().getFullYear();

const AdminFooter = () => {
  return (
    <footer className="main-footer">
      <strong>
        Copyright © {currentYear}{" "}
        <a href="#">Christ Life Academy Foundation Inc</a> . All rights reserved.
        <a href="#">BSIS CIS406 Night Class</a>
      </strong>
    </footer>
  );
};

export default AdminFooter;
